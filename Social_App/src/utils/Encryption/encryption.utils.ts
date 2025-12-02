import crypto from "node:crypto";
import fs from "node:fs";
const IV_LENGTH = parseInt(process.env.IV_LENGTH as string);
const ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_KEY as string);


export const encrypt = (text:string):string => {

const iv = crypto.randomBytes(IV_LENGTH);
console.log("iv",iv);
const cipher = crypto.createCipheriv("aes-256-cbc", ENCRYPTION_KEY, iv);
console.log("cipher",cipher);

let encrypted = cipher.update(text, "utf8", "hex");
console.log("encrypted",encrypted);
encrypted += cipher.final("hex");
console.log("encrypted_final",encrypted);
return iv.toString("hex")+"_"+encrypted ;
}

export const decrypt = (text:string):string => {  
  // Check if text is in the expected format (iv_encrypted)
  if (!text || !text.includes("_")) {
    return text;
  }
  
  try {
    const [iv, encrypted] = text.split("_");
    
    // Validate IV and encrypted parts exist
    if (!iv || !encrypted) {
      return text;
    }

    const decipher = crypto.createDecipheriv("aes-256-cbc", ENCRYPTION_KEY, Buffer.from(iv, "hex"));
    let decrypted = decipher.update(encrypted, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted;
  } catch (error) {
    console.error("Decryption failed, returning original text:", error);
    return text;
  }
}

if (fs.existsSync("public.pem") && fs.existsSync("private.pem")) {
  console.log("public.pem and private.pem already exist");
}else{
  const {publicKey, privateKey} = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: {
      type: "pkcs1",
      format: "pem"
    },
    privateKeyEncoding: {
      type: "pkcs1",
      format: "pem"
    }
  })
  
  fs.writeFileSync("public.pem", publicKey);
  fs.writeFileSync("private.pem", privateKey);
}



