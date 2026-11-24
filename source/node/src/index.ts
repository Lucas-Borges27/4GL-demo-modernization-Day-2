import { createApp } from './app';

const port = Number(process.env.PORT || 3000);
createApp().listen(port, () => {
  console.log(`Server running on port ${port}`);
  console.log(`Telas: http://localhost:${port}/  |  Swagger: http://localhost:${port}/swagger`);
});
