from django.contrib import admin
from .models import StaffUser, Student, BasicStudent, StudentClassLog, StudentClassLogHistory, StudentPayment, PaymentHistory

@admin.register(StaffUser)
class StaffUserAdmin(admin.ModelAdmin):
    list_display = ('full_name', 'username', 'role', 'place', 'status', 'created_at')
    list_filter = ('status', 'role', 'place')
    search_fields = ('full_name', 'username', 'email')

admin.site.register(Student)
admin.site.register(BasicStudent)
admin.site.register(StudentClassLog)
admin.site.register(StudentClassLogHistory)
admin.site.register(StudentPayment)
admin.site.register(PaymentHistory)

