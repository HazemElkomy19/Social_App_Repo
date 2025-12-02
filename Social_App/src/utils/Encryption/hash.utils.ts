import bcrypt from "bcrypt";

export const generateHash = (password:string , saltRounds:number = parseInt(process.env.SALT_ROUNDS as string)):string => {
    return bcrypt.hashSync(password,saltRounds);
}

export const compareHash = (password:string,hash:string):boolean => {
    return bcrypt.compareSync(password,hash);
}