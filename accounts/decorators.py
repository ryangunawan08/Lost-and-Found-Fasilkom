from functools import wraps

from django.contrib.auth.decorators import login_required
from django.core.exceptions import PermissionDenied
from django.shortcuts import get_object_or_404


def owner_required(model, owner_field="reporter"):
    """
    Use on a view that takes `pk` as a URL kwarg.
    Ensures request.user is the owner of the object before letting the view run.
    """
    def decorator(view_func):
        @wraps(view_func)
        @login_required
        def wrapper(request, pk, *args, **kwargs):
            obj = get_object_or_404(model, pk=pk)
            if getattr(obj, owner_field) != request.user:
                raise PermissionDenied("Kamu tidak memiliki izin untuk mengubah laporan ini.")
            return view_func(request, pk, *args, **kwargs)
        return wrapper
    return decorator