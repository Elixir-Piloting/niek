# Quick Setup Guide

## Step 1: Install Dependencies

```bash
npm install
```

This will automatically run `prisma generate` after installation (via postinstall script).

## Step 2: Set Up Database

1. **Create a PostgreSQL database** (local or cloud)

2. **Set DATABASE_URL in `.env`**:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/vetmed?schema=public"
   ```

3. **Run migrations**:
   ```bash
   npm run db:migrate
   ```

## Step 3: Ingest Initial Data

1. **Start the development server**:
   ```bash
   npm run dev
   ```

2. **Navigate to Admin page**: http://localhost:3000/admin/manage

3. **Click "Ingest from Official Source"** to fetch and import the CSV data

   OR

   **Upload the local CSV file** (`metadatadib.csv`) using the "Manual CSV Upload" section

## Step 4: Start Using the App

Navigate to http://localhost:3000 to start searching for veterinary medicines!

## Troubleshooting

### Prisma Client Error

If you see `Module '@prisma/client' has no exported member 'PrismaClient'`:

```bash
npm run db:generate
```

### Database Connection Issues

- Verify your `DATABASE_URL` is correct
- Ensure PostgreSQL is running
- Check database credentials

### CSV Ingestion Fails

- Verify the CSV file format (pipe-delimited)
- Check that the CSV has the correct column headers
- Review browser console and server logs for errors

## Useful Commands

```bash
# Generate Prisma Client
npm run db:generate

# Create a new migration
npm run db:migrate

# Open Prisma Studio (database GUI)
npm run db:studio

# Development server
npm run dev

# Build for production
npm run build
```
