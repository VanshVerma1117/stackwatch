import type {Request , Response , NextFunction} from 'express';
import {pool} from "../db.js"

export async function requireApiKey(
 req: Request,
 res: Response,
 next: NextFunction
):Promise<void>{
const key = req.header('x-api-key');

if(!key){
    res.status(401).json({error:'Unauthorized'});
    return;
}

const result = await pool.query('SELECT id FROM projects where api_key = $1', [key]);
const project = result.rows[0];

if(!project){
    res.status(401).json({error:'Unauthorized'});
    return;
}

res.locals.projectId = project.id;
next();
}