export function cleanText(text) {

    if (typeof text !== "string") {
        throw new Error("Invalid text received in cleanText");
    }

    return text
        .replace(/\r\n/g, "\n")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}


export function redactContactInformation(text) {

    if (typeof text !== "string") {
        throw new Error("Invalid text received in redactContactInformation");
    }

    return text
        .replace(
            /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
            "[EMAIL REDACTED]"
        )
        .replace(
            /(?:\+91[\s-]?)?[6-9]\d{9}\b/g,
            "[PHONE REDACTED]"
        );
}