import type { NextFunction, Request, Response } from "express";
import { createSupabaseClient } from "./client.js";
import { prisma } from "./db.js";

// declare the type of userId globally
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

const client = createSupabaseClient();

export async function middleware(req: Request, res: Response, next: NextFunction) {
    const token = req.headers.authorization;

    const data = await client.auth.getUser(token)
    const userId = data.data.user?.id
    if (!userId) {
        console.log(`[auth] rejected. tokenType=${typeof token} len=${token?.length} error=${data.error?.message}`);
    }
    if(userId) {
       try {
         // two way sync for the supabse databse for the auth user
        await prisma.user.create({
            data: {
                email: data.data.user?.email!,
                provider: data.data.user?.app_metadata.provider === "google" ? "Google" : "Github",
                name: data.data.user?.user_metadata.full_name,
                supabaseId: data.data.user!.id
            }
        })
       } catch (err) {
        console.log(err)
       }
    req.userId = userId;
    next();
    } else {
        res.status(403).json({
            msg: "Incorrect Token"
        })
    }
    
}