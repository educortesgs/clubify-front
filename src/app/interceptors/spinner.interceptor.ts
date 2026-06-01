import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { SpinnerService } from '../shared/services/spinner.service';

export const spinnerInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.headers.has('X-Skip-Spinner')) {
    const cleanReq = req.clone({ headers: req.headers.delete('X-Skip-Spinner') });
    return next(cleanReq);
  }

  const spinner = inject(SpinnerService);
  spinner.show();
  return next(req).pipe(finalize(() => spinner.hide()));
};
