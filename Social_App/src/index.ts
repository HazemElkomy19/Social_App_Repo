// src/index.ts
import 'dotenv/config';
import express, { Express, Request, Response, NextFunction } from 'express';
import * as controllers from './Modules/controllers.index';
import { dbConnection } from './DB/db.connection';
import { HttpException } from './utils';
import { failedResponse } from './utils';
import cors from 'cors';
import { Server } from 'socket.io';
import { ioInitializer } from './Gateways/socketIo.gateways';
import morgan from 'morgan';
import { createHandler } from 'graphql-http/lib/use/express';
import { mainSchema } from './GraphQl/main.gql';
import { authentication } from './Middlewares';
import { IRequest } from './Common';
  const app: Express = express();
const port: number | string =  5000;
app.use(cors());
app.use(express.json());
app.all('/graphql',authentication,createHandler({ schema:mainSchema , context:(req)=>({user:(req.raw as IRequest).loggedInUser}) }))
app.use(morgan('dev'));
dbConnection();

app.use('/api/auth', controllers.authController);
app.use('/api/users', controllers.profileController);
app.use('/api/profile-updates', controllers.profileUpdateController);
app.use('/api/posts', controllers.postsController);
app.use('/api/reacts', controllers.reactController);
app.use('/api/comments', controllers.commentsController);


app.use((err:HttpException | null,req:Request,res:Response,next:NextFunction)=>{
  const status =500;
  const message = "Something went wrong";
  console.log(err);
    if(err){
        if(err instanceof HttpException){
            return res.status(err.statusCode || status).json(failedResponse(err.message,err.statusCode,err.error));
        }
        else{
            return res.status(status).json(failedResponse(message,status,err));
        }
    }
    
})

// Start the server
const server = app.listen(port, () => {
  console.log(`[server]: Server is running at http://localhost:${port}`);
});
ioInitializer(server);
