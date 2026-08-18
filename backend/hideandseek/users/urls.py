from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    StudentViewSet, StudentClassLogViewSet, BasicStudentViewSet, 
    StudentPaymentViewSet, PaymentHistoryViewSet, StaffUserViewSet, staff_login,
    request_password_reset, verify_password_reset, verify_otp_only
)

router = DefaultRouter()
router.register(r'users', StudentViewSet)
router.register(r'class-logs', StudentClassLogViewSet)
router.register(r'basic-users', BasicStudentViewSet)
router.register(r'payments', StudentPaymentViewSet)
router.register(r'payment-history', PaymentHistoryViewSet)
router.register(r'staff-users', StaffUserViewSet)

urlpatterns = [
    path('staff-login/', staff_login, name='staff-login'),
    path('request-password-reset/', request_password_reset, name='request_password_reset'),
    path('verify-otp-only/', verify_otp_only, name='verify_otp_only'),
    path('verify-password-reset/', verify_password_reset, name='verify_password_reset'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('', include(router.urls)),
]
