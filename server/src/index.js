import dotenv from 'dotenv';
import { createApp } from './app.js';

dotenv.config();

const port = Number.parseInt(process.env.PORT || '5000', 10);
const app = createApp();

app.listen(port, () => {
  console.log(`EnterpriseFlow AI server listening on http://localhost:${port}`);
});
