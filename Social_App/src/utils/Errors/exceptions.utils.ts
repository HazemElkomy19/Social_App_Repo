import { HttpException } from "./http-exception.errors";

export class BadRequestException extends HttpException  {
    constructor(message:string , public error?:Object){
        super(message,400,error);
    }
}

export class UnauthorizedException extends HttpException  {
    constructor(message:string , public error?:Object){
        super(message,401,error);
    }
}

export class NotFoundException extends HttpException  {
    constructor(message:string , public error?:Object){
        super(message,404,error);
    }
}

export class ConflictException extends HttpException  {
    constructor(message:string , public error?:Object){
        super(message,409,error);
    }
}


    