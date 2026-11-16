
import ImageKit from "@imagekit/nodejs";
import dotenv from "dotenv";

dotenv.config();

let client

function getClient() {
    if (!process.env.IMAGEKIT_PRIVATE_KEY) {
        throw new Error("Image uploads are not configured. Set IMAGEKIT_PRIVATE_KEY on the backend.")
    }
    if (!client) {
        client = new ImageKit({ privateKey: process.env.IMAGEKIT_PRIVATE_KEY })
    }
    return client
}

async function uploadFile(buffer) {
    const response = await getClient().files.upload({
        file: buffer.toString("base64"),
        fileName: "image.jpg",
    });

    return response;
}

export default uploadFile;
