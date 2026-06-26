import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';

interface Role {
    _id: string;
    role: string;
}

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private reflector: Reflector) {}

    canActivate(
        context: ExecutionContext,
    ): boolean | Promise<boolean> | Observable<boolean> {
        const requiredRoles = this.reflector.getAllAndOverride<string[]>(
            'ROLES_KEY',
            [context.getHandler(), context.getClass()],
        );
        if (!requiredRoles) return true;

        const request = context.switchToHttp().getRequest();
        const userRoles: Role[] = request.user.roles;

        const matchedRole = userRoles.find((role) =>
            requiredRoles.includes(role.role),
        );

        return userRoles.some((role) => requiredRoles.includes(role.role));
    }
}
