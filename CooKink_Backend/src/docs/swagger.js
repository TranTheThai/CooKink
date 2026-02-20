const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'CooKink API',
      version: '0.1.0',
      description: 'API docs for CooKink (Auth, Recipes, AI assist)',
    },
    servers: [{ url: 'http://localhost:5001/api' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        AuthRequest: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            email: { type: 'string' },
            password: { type: 'string' },
          },
        },
        Recipe: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            description: { type: 'string' },
            servings: { type: 'string' },
            cookTime: { type: 'string' },
            ingredients: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  amount: { type: 'string' },
                },
              },
            },
            steps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  text: { type: 'string' },
                  imageUrl: { type: 'string' },
                },
              },
            },
            imageUrl: { type: 'string' },
            gallery: { type: 'array', items: { type: 'string' } },
            tags: { type: 'array', items: { type: 'string' } },
            notes: { type: 'string' },
            likes: { type: 'number' },
            cooksnaps: { type: 'number' },
            visibility: { type: 'string' },
          },
        },
      },
    },
    paths: {
      '/auth/register': {
        post: {
          summary: 'Register user',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthRequest' } } },
          },
          responses: { 201: { description: 'Created' } },
        },
      },
      '/auth/login': {
        post: {
          summary: 'Login user',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthRequest' } } },
          },
          responses: { 200: { description: 'OK' } },
        },
      },
      '/recipes': {
        get: { summary: 'List public recipes', responses: { 200: { description: 'OK' } } },
        post: {
          summary: 'Create recipe',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Recipe' } } },
          },
          responses: { 201: { description: 'Created' } },
        },
      },
      '/recipes/{id}': {
        get: {
          summary: 'Get recipe by id',
          parameters: [{ name: 'id', in: 'path', required: true }],
          responses: { 200: { description: 'OK' } },
        },
        put: {
          summary: 'Update recipe',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Recipe' } } },
          },
          responses: { 200: { description: 'OK' } },
        },
        delete: {
          summary: 'Delete recipe',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true }],
          responses: { 204: { description: 'No content' } },
        },
      },
      '/ai/assist': {
        post: {
          summary: 'AI cooking assist',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { prompt: { type: 'string' } },
                },
              },
            },
          },
          responses: { 200: { description: 'OK' } },
        },
      },
    },
  },
  apis: [],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = { swaggerSpec };
