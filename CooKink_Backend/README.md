# CooKink Backend

Basic Express + MongoDB API with Auth, Recipes, and AI stub.

## Swagger
- http://localhost:5001/api-docs

## Cloudinary (Signed Upload)
Required env:
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Endpoint:
- `POST /api/uploads/signature` (auth required)
- Body: `{ "folder": "cookink/recipes" }`
