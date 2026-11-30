from django import forms
from django.contrib.auth.forms import UserCreationForm

from .models import User


class RegisterForm(UserCreationForm):
    full_name = forms.CharField(max_length=150, required=True, label="Nama Lengkap")
    contact = forms.CharField(max_length=100, required=False, label="Kontak (No. HP/LINE/WhatsApp)")
    email = forms.EmailField(required=True)

    class Meta:
        model = User
        fields = ("username", "full_name", "email", "contact", "password1", "password2")

    def save(self, commit=True):
        user = super().save(commit=False)
        user.full_name = self.cleaned_data["full_name"]
        user.contact = self.cleaned_data.get("contact", "")
        user.email = self.cleaned_data["email"]
        if commit:
            user.save()
        return user