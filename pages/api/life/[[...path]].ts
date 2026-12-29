import app from "../../../server";

// Next supplies the Node request and response, Express owns parsing and routing.
export const config = { api: { bodyParser: false, externalResolver: true } };
export default app;
