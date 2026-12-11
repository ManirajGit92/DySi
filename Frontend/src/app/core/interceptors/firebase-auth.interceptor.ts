import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Auth, authState } from '@angular/fire/auth';
import { from, switchMap, take } from 'rxjs';
import { environment } from '../../../environments/environment';

/**
 * Automatically attaches the signed-in user's Firebase ID token as an
 * Authorization Bearer header for all requests to the DySi .NET API.
 */
export const firebaseAuthInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiBaseUrl)) {
    return next(req);
  }

  const auth = inject(Auth);
  const currentUser = auth.currentUser;

  if (currentUser) {
    return from(currentUser.getIdToken()).pipe(
      switchMap((token) =>
        next(
          req.clone({
            setHeaders: {
              Authorization: `Bearer ${token}`,
            },
          }),
        ),
      ),
    );
  }

  // On hard page reload, wait for Firebase Auth to restore the session before sending API calls
  return authState(auth).pipe(
    take(1),
    switchMap((user) => {
      if (!user) {
        return next(req);
      }
      return from(user.getIdToken()).pipe(
        switchMap((token) =>
          next(
            req.clone({
              setHeaders: {
                Authorization: `Bearer ${token}`,
              },
            }),
          ),
        ),
      );
    }),
  );
};
