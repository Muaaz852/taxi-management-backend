import { IsString } from "class-validator";

export class ShiftRidesFilters{
    @IsString()
    searchQuery: string;
} 