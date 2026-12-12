import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { filter, map, of, switchMap, take } from 'rxjs';

import { AuthService } from '../services/auth.service';

export const superAdminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.authInitialized$.pipe(
    filter((initialized) => initialized),
    switchMap(() => authService.user$),
    take(1),
    switchMap((user) => {
      if (!user) {
        void router.navigate(['/official/admin']);
        return of(false);
      }
      return authService.isSuperAdmin$.pipe(
        take(1),
        map((isSuper) => {
          if (isSuper) {
            return true;
          }
          void router.navigate(['/official']);
          return false;
        }),
      );
    }),
  );
};
