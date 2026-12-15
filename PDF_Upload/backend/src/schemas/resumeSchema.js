import {z} from "zod";

export const resumeSchema=z.object({
    name:z.string(),
    skills:z.array(z.string()),
    education:z.array(
        z.object({
            degreee:z.string(),
            specialization:z.string(),
            institution:z.string(),
            year:z.string()
        })
    ),
    experience:z.array(
        z.object({
            comapany:z.string(),
            designation:z.string(),
            duration:z.string(),
            responsibilities:z.array(
                z.string()
            )
        })
    ),
    summary:z.string()
});

export const resumeJsonSchema=z.toJSONSchema(
    resumeSchema,{
        target:"draft-07"
    }
)