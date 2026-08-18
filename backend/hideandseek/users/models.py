from django.db import models

class Student(models.Model):
    GENDER_CHOICES = [
        ('Male', 'Male'),
        ('Female', 'Female'),
    ]
    ASSESSMENT_MODE_CHOICES = [
        ('Online', 'Online'),
        ('Offline', 'Offline'),
    ]

    # Basic Info
    student_name = models.CharField(max_length=200, default='', db_index=True)
    age = models.IntegerField(default=0)
    date_of_birth = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES, default='Male')
    class_grade = models.CharField(max_length=50, default='')
    school = models.CharField(max_length=200, default='')
    medium = models.CharField(max_length=50, default='')
    parent_guardian = models.CharField(max_length=200, default='')
    contact_number = models.CharField(max_length=20, default='')
    
    assessment_date = models.DateField(null=True, blank=True)
    assessment_mode = models.CharField(max_length=20, choices=ASSESSMENT_MODE_CHOICES, default='Offline')
    assessed_by = models.CharField(max_length=200, default='')
    
    # 1. Behaviour & Attention
    beh_eye_contact = models.IntegerField(default=0)
    beh_sitting_tolerance = models.IntegerField(default=0)
    beh_attention_concentration = models.IntegerField(default=0)
    beh_following_instructions = models.IntegerField(default=0)

    # 2. English Language Skills
    eng_alphabet_recognition = models.IntegerField(default=0)
    eng_phonics_awareness = models.IntegerField(default=0)
    eng_reading = models.IntegerField(default=0)
    eng_writing = models.IntegerField(default=0)
    eng_dictation = models.IntegerField(default=0)
    eng_vocabulary = models.IntegerField(default=0)
    eng_sentence_formation = models.IntegerField(default=0)

    # 3. Malayalam Language Skills
    mal_letter_recognition = models.IntegerField(default=0)
    mal_reading = models.IntegerField(default=0)
    mal_writing = models.IntegerField(default=0)
    mal_dictation = models.IntegerField(default=0)

    # 4. Mathematics
    math_number_recognition = models.IntegerField(default=0)
    math_number_writing = models.IntegerField(default=0)
    math_counting = models.IntegerField(default=0)
    math_backward_counting = models.IntegerField(default=0)
    math_before_after_numbers = models.IntegerField(default=0)
    math_missing_numbers = models.IntegerField(default=0)

    # Basic Mathematical Skills
    math_addition = models.IntegerField(default=0)
    math_subtraction = models.IntegerField(default=0)
    math_multiplication = models.IntegerField(default=0)
    math_division = models.IntegerField(default=0)

    # 5. Cognitive Skills
    cog_memory = models.IntegerField(default=0)
    cog_logical_thinking = models.IntegerField(default=0)
    cog_problem_solving = models.IntegerField(default=0)
    cog_visual_perception = models.IntegerField(default=0)
    cog_pattern_recognition = models.IntegerField(default=0)

    # 6. Communication Skills
    com_listening = models.IntegerField(default=0)
    com_speaking = models.IntegerField(default=0)
    com_understanding_instructions = models.IntegerField(default=0)
    com_answering_questions = models.IntegerField(default=0)
    com_social_interaction = models.IntegerField(default=0)

    # 8. Student Strengths
    strengths = models.TextField(blank=True, default='')

    # 9. Areas Needing Improvement
    areas_needing_improvement = models.TextField(blank=True, default='')

    # 10. Recommended Intervention
    int_remedial_education = models.BooleanField(default=False)
    int_reading_enhancement = models.BooleanField(default=False)
    int_writing_development = models.BooleanField(default=False)
    int_phonics_training = models.BooleanField(default=False)
    int_number_skill_development = models.BooleanField(default=False)
    int_cognitive_skill_training = models.BooleanField(default=False)
    int_communication_skill_training = models.BooleanField(default=False)
    int_behaviour_management = models.BooleanField(default=False)
    int_parent_guidance = models.BooleanField(default=False)
    int_iep = models.BooleanField(default=False)

    # 11. Home Support Recommendations
    home_support_recommendations = models.TextField(blank=True, default='')

    # 12. Overall Assessment Summary
    overall_assessment_summary = models.TextField(blank=True, default='')

    # Assessor Details
    assessor_designation = models.CharField(max_length=200, blank=True, default='')
    assessor_signature = models.CharField(max_length=200, blank=True, default='')
    place = models.CharField(max_length=100, choices=[
        ('Online', 'Online'),
        ('Calicut', 'Calicut'),
        ('Narikkuni', 'Narikkuni'),
        ('Palolithazham', 'Palolithazham'),
        ('Ellettil Vattoly', 'Ellettil Vattoly'),
    ], default='Calicut')

    enrollment_date = models.DateField(auto_now_add=True)

    def __str__(self):
        return self.student_name

class StudentClassLog(models.Model):
    date = models.DateField(db_index=True)
    teacher_name = models.CharField(max_length=200, db_index=True)
    student_name = models.CharField(max_length=200, db_index=True)
    class_grade = models.CharField(max_length=50)
    subject = models.CharField(max_length=100)
    tuition_remedial = models.CharField(max_length=50, choices=[('Tuition', 'Tuition'), ('Remedial', 'Remedial')], default='Tuition')
    place = models.CharField(max_length=100, choices=[
        ('Online', 'Online'),
        ('Calicut', 'Calicut'),
        ('Narikkuni', 'Narikkuni'),
        ('Palolithazham', 'Palolithazham'),
        ('Ellettil Vattoly', 'Ellettil Vattoly'),
    ], default='Calicut')
    duration = models.CharField(max_length=50)
    topic_covered = models.TextField()
    homework = models.TextField(blank=True, default='')
    class_status = models.CharField(max_length=50)
    remarks = models.TextField(blank=True, default='')
    rating = models.IntegerField(default=5)
    version = models.IntegerField(default=1)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.student_name} - {self.date} ({self.subject})"

class StudentClassLogHistory(models.Model):
    log = models.ForeignKey(StudentClassLog, on_delete=models.CASCADE, related_name='history')
    date = models.DateField()
    teacher_name = models.CharField(max_length=200)
    student_name = models.CharField(max_length=200)
    class_grade = models.CharField(max_length=50)
    subject = models.CharField(max_length=100)
    tuition_remedial = models.CharField(max_length=50)
    place = models.CharField(max_length=100)
    duration = models.CharField(max_length=50)
    topic_covered = models.TextField()
    homework = models.TextField(blank=True, default='')
    class_status = models.CharField(max_length=50)
    remarks = models.TextField(blank=True, default='')
    rating = models.IntegerField(default=5)
    
    changed_by = models.CharField(max_length=200, default='Unknown')
    changed_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"History of {self.log} on {self.changed_at.strftime('%Y-%m-%d %H:%M:%S')}"


class StaffUser(models.Model):
    ROLE_CHOICES = [
        ('Manager', 'Manager'),
        ('Head', 'Head'),
        ('Assessor', 'Assessor'),
        ('Mentor', 'Mentor'),
    ]
    PLACE_CHOICES = [
        ('All Centers', 'All Centers'),
        ('Online', 'Online'),
        ('Calicut', 'Calicut'),
        ('Narikkuni', 'Narikkuni'),
        ('Palolithazham', 'Palolithazham'),
        ('Ellettil Vattoly', 'Ellettil Vattoly'),
    ]
    STATUS_CHOICES = [
        ('Pending', 'Pending Approval'),
        ('Approved', 'Approved'),
        ('Rejected', 'Rejected'),
        ('Deleted', 'Deleted'),
    ]
    EMERGENCY_CHOICES = [
        ('Mother', 'Mother'),
        ('Father', 'Father'),
        ('Other', 'Other'),
    ]

    full_name = models.CharField(max_length=200)
    username = models.CharField(max_length=150, unique=True)
    password = models.CharField(max_length=128)
    profile_photo = models.TextField(blank=True, default='')
    role = models.CharField(max_length=50, choices=ROLE_CHOICES, default='Mentor', db_index=True)
    place = models.CharField(max_length=100, choices=PLACE_CHOICES, default='Calicut', db_index=True)
    
    phone_number_1 = models.CharField(max_length=20)
    phone_number_2 = models.CharField(max_length=20)
    email = models.EmailField(unique=True)
    date_of_birth = models.DateField()
    address = models.TextField()
    joining_date = models.DateField()
    subjects_classes_handling = models.TextField(blank=True, default='')
    
    emergency_contact_person = models.CharField(max_length=50, choices=EMERGENCY_CHOICES, default='Mother')
    emergency_phone_number = models.CharField(max_length=20)
    
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default='Pending')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.full_name} ({self.role} - {self.place})"

class BasicStudent(models.Model):
    student_name = models.CharField(max_length=200, db_index=True)
    class_grade = models.CharField(max_length=50)
    subject = models.CharField(max_length=100)
    tuition_remedial = models.CharField(max_length=50, choices=[('Tuition', 'Tuition'), ('Remedial', 'Remedial')], default='Tuition')
    place = models.CharField(max_length=100, choices=[
        ('Calicut', 'Calicut'),
        ('Narikkuni', 'Narikkuni'),
        ('Palolithazham', 'Palolithazham'),
        ('Ellettil vattoli', 'Ellettil vattoli'),
    ], default='Calicut')
    class_time = models.CharField(max_length=100)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.student_name} - {self.class_grade}"

class StudentPayment(models.Model):
    student_name = models.CharField(max_length=200, default='', db_index=True)
    course_program = models.CharField(max_length=200, choices=[
        ('Remedial', 'Remedial'),
        ('Tuition', 'Tuition'),
        ('Handwriting', 'Handwriting'),
    ], default='Remedial')
    center = models.CharField(max_length=100, choices=[
        ('Online', 'Online'),
        ('Karaparamba', 'Karaparamba'),
        ('Narikkuni', 'Narikkuni'),
        ('Elettil Vattoly', 'Elettil Vattoly'),
        ('Palolithazham', 'Palolithazham'),
    ], default='Online')
    
    payment_frequency = models.CharField(max_length=50, choices=[
        ('Monthly', 'Monthly'),
        ('Quarterly', 'Quarterly'),
        ('Term-wise', 'Term-wise'),
        ('One-time', 'One-time'),
        ('Custom', 'Custom / Installments'),
    ], default='Monthly')
    
    assessment_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    course_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    
    payment_status = models.CharField(max_length=50, choices=[
        ('Pending', 'Pending'),
        ('Partially Paid', 'Partially Paid'),
        ('Paid', 'Paid'),
    ], default='Pending', db_index=True)
    
    next_due_date = models.DateField(null=True, blank=True)
    
    fee_concession_details = models.TextField(blank=True, default='')
    special_instructions = models.TextField(blank=True, default='')
    parent_request = models.TextField(blank=True, default='')
    internal_office_notes = models.TextField(blank=True, default='')

    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def total_fee(self):
        return self.course_fee - self.discount
    
    @property
    def total_paid(self):
        return sum(history.amount for history in self.history.all())

    @property
    def outstanding_balance(self):
        return self.total_fee - self.total_paid

    def auto_update_status(self):
        total = self.total_fee
        paid = self.total_paid
        if paid >= total and total > 0:
            self.payment_status = 'Paid'
        elif paid > 0:
            self.payment_status = 'Partially Paid'
        else:
            self.payment_status = 'Pending'

    def __str__(self):
        return f"Payment for {self.student_name}"

class PaymentHistory(models.Model):
    payment = models.ForeignKey(StudentPayment, on_delete=models.CASCADE, related_name='history')
    date = models.DateField(db_index=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_method = models.CharField(max_length=50, choices=[
        ('Cash', 'Cash'),
        ('UPI', 'UPI'),
        ('Bank Transfer', 'Bank Transfer'),
        ('Card', 'Card'),
    ])
    receipt_number = models.CharField(max_length=100, blank=True, default='')
    staff_name = models.CharField(max_length=100)
    remarks = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.amount} on {self.date} for {self.payment.student_name}"

class PasswordResetOTP(models.Model):
    email = models.EmailField()
    otp = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"OTP for {self.email}"
