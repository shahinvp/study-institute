from rest_framework import viewsets, status
from rest_framework.decorators import api_view, action
from rest_framework.response import Response
from django.db.models import Q
from .models import Student, StudentClassLog, StudentClassLogHistory, BasicStudent, StaffUser, StudentPayment, PaymentHistory, PasswordResetOTP
from .serializers import StudentSerializer, StudentClassLogSerializer, StudentClassLogHistorySerializer, BasicStudentSerializer, StaffUserSerializer, StudentPaymentSerializer, PaymentHistorySerializer
import random
from django.core.mail import send_mail
from django.utils import timezone
from datetime import timedelta

from rest_framework_simplejwt.tokens import RefreshToken, UntypedToken
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError

class StaffUserViewSet(viewsets.ModelViewSet):
    queryset = StaffUser.objects.all().order_by('-id')
    serializer_class = StaffUserSerializer

    def get_queryset(self):
        # Exclude 'Deleted' staff so they don't show up in the frontend list
        return StaffUser.objects.exclude(status='Deleted').order_by('-id')

    def destroy(self, request, *args, **kwargs):
        # Intercept the DELETE request for soft deletion
        instance = self.get_object()
        instance.status = 'Deleted'
        instance.save()
        return Response(status=status.HTTP_204_NO_CONTENT)

@api_view(['POST'])
def staff_login(request):
    username_email = request.data.get('username') or request.data.get('email')
    password = request.data.get('password')
    
    if not username_email or not password:
        return Response({'error': 'Username/Email and Password are required.'}, status=status.HTTP_400_BAD_REQUEST)
    
    user = StaffUser.objects.filter(
        Q(username=username_email) | Q(email=username_email)
    ).first()
    
    if not user or user.password != password:
        return Response({'error': 'Invalid credentials.'}, status=status.HTTP_401_UNAUTHORIZED)
        
    if user.status != 'Approved':
        return Response({'error': f'Your account status is currently "{user.status}". Please contact the Manager for approval.'}, status=status.HTTP_403_FORBIDDEN)
        
    # Generate JWT Access & Refresh Tokens
    refresh = RefreshToken.for_user(user)
    refresh['username'] = user.username
    refresh['role'] = user.role

    serializer = StaffUserSerializer(user)
    return Response({
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'user': serializer.data
    }, status=status.HTTP_200_OK)

class StudentViewSet(viewsets.ModelViewSet):
    queryset = Student.objects.all().order_by('-id')
    serializer_class = StudentSerializer

class StudentClassLogViewSet(viewsets.ModelViewSet):
    queryset = StudentClassLog.objects.all().order_by('-date', '-id')
    serializer_class = StudentClassLogSerializer

    @action(detail=True, methods=['get'])
    def history(self, request, pk=None):
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return Response({'error': 'Authentication required. Please provide a Bearer token.'}, status=status.HTTP_401_UNAUTHORIZED)
        
        token_string = auth_header.split(' ')[1]
        try:
            validated_token = UntypedToken(token_string)
            role = validated_token.get('role')
            if role != 'Manager':
                return Response({'error': 'Forbidden: Only managers can view history.'}, status=status.HTTP_403_FORBIDDEN)
        except (InvalidToken, TokenError):
            return Response({'error': 'Invalid token'}, status=status.HTTP_401_UNAUTHORIZED)

        log = self.get_object()
        history = StudentClassLogHistory.objects.filter(log=log).order_by('-changed_at')
        serializer = StudentClassLogHistorySerializer(history, many=True)
        return Response(serializer.data)

class BasicStudentViewSet(viewsets.ModelViewSet):
    queryset = BasicStudent.objects.all().order_by('-id')
    serializer_class = BasicStudentSerializer

class StudentPaymentViewSet(viewsets.ModelViewSet):
    queryset = StudentPayment.objects.all().order_by('-id')
    serializer_class = StudentPaymentSerializer

class PaymentHistoryViewSet(viewsets.ModelViewSet):
    queryset = PaymentHistory.objects.all().order_by('-date', '-id')
    serializer_class = PaymentHistorySerializer

@api_view(['POST'])
def request_password_reset(request):
    email = request.data.get('email')
    if not email:
        return Response({'error': 'Email is required.'}, status=status.HTTP_400_BAD_REQUEST)
    
    user = StaffUser.objects.filter(email=email).first()
    if not user:
        return Response({'error': 'No account found with this email address.'}, status=status.HTTP_404_NOT_FOUND)
        
    otp = str(random.randint(100000, 999999))
    
    # Save or update OTP
    PasswordResetOTP.objects.filter(email=email).delete() # clear old OTPs
    PasswordResetOTP.objects.create(email=email, otp=otp)
    
    try:
        send_mail(
            'Hide and Seek - Password Reset OTP',
            f'Hello {user.full_name},\n\nYour OTP for password reset is: {otp}\n\nThis OTP is valid for 1 minutes.',
            None,
            [email],
            fail_silently=False,
        )
        return Response({'message': 'OTP sent successfully to your email.'}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({'error': f'Failed to send email. Error: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
def verify_otp_only(request):
    email = request.data.get('email')
    otp = request.data.get('otp')
    
    if not email or not otp:
        return Response({'error': 'Email and OTP are required.'}, status=status.HTTP_400_BAD_REQUEST)
        
    otp_record = PasswordResetOTP.objects.filter(email=email, otp=otp).first()
    
    if not otp_record:
        # Delete any existing OTP for this email on failed attempt
        PasswordResetOTP.objects.filter(email=email).delete()
        return Response({'error': 'Invalid OTP. You must request a new one.'}, status=status.HTTP_400_BAD_REQUEST)
        
    if timezone.now() > otp_record.created_at + timedelta(minutes=1):
        otp_record.delete()
        return Response({'error': 'OTP has expired. Please request a new one.'}, status=status.HTTP_400_BAD_REQUEST)
        
    return Response({'message': 'OTP verified successfully.'}, status=status.HTTP_200_OK)


@api_view(['POST'])
def verify_password_reset(request):
    email = request.data.get('email')
    otp = request.data.get('otp')
    new_password = request.data.get('new_password')
    
    if not email or not otp or not new_password:
        return Response({'error': 'Email, OTP, and new password are required.'}, status=status.HTTP_400_BAD_REQUEST)
        
    otp_record = PasswordResetOTP.objects.filter(email=email, otp=otp).first()
    
    if not otp_record:
        PasswordResetOTP.objects.filter(email=email).delete()
        return Response({'error': 'Invalid OTP. You must request a new one.'}, status=status.HTTP_400_BAD_REQUEST)
        
    if timezone.now() > otp_record.created_at + timedelta(minutes=1):
        otp_record.delete()
        return Response({'error': 'OTP has expired. Please request a new one.'}, status=status.HTTP_400_BAD_REQUEST)
        
    user = StaffUser.objects.filter(email=email).first()
    if user:
        user.password = new_password
        user.save()
        otp_record.delete()
        return Response({'message': 'Password reset successfully.'}, status=status.HTTP_200_OK)
        
    return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)
