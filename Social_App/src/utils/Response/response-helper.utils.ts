import { ISuccessResponse , IErrorResponse } from "../../Common"


export function successResponse<T>(message:string="your request has been processed successfully",status:number=200,data?:T):ISuccessResponse{
    return {
        meta:{
            status,
            success:true,
            
        },
        data:{
            message,
            data
        }
    }
}

export function failedResponse(message:string="your request has failed",status:number=500,error?:Object):IErrorResponse{
    return {
        meta:{
            status,
            success:false,
            
        },
        error:{
            message,
            context:error
        }
    }   
}