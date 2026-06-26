import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../auth/schema/userSchema';
import { Role, RoleSchema } from '../auth/schema/roleSchema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Role.name, schema: RoleSchema },
            { name: User.name, schema: UserSchema },
        ]),
    ],
    providers: [UserService],
    controllers: [UserController],
})
export class UserModule {}
