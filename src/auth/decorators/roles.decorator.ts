import { SetMetadata } from '@nestjs/common';
import { RoleEnum } from '../../core/constants/decorator-role.enum';

export const Roles = (...roles: RoleEnum[]) => SetMetadata('ROLES_KEY', roles);
