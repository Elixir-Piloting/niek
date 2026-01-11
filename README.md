# VetMed Library

A searchable, always-updated catalogue of veterinary medicines for vets, clinics, and pet owners.

## Features

- 🔍 **Advanced Search & Filter**: Search by product name, active ingredients, target species, pharmaceutical form, administration route, and availability status
- 📄 **Product Details**: Full product information with links to official PDFs and product pages
- 📊 **Cursor-based Pagination**: Efficient pagination for large datasets
- 🔄 **CSV Data Ingestion**: Automatic or manual CSV updates from official sources
- 🎨 **Modern UI**: Built with Next.js, Shadcn UI, and TailwindCSS
- 🌓 **Dark/Light Theme**: System-aware theme switching
- ⚡ **Fast & Responsive**: TanStack Query caching and server-side filtering

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript
- **UI**: Shadcn UI, TailwindCSS
- **Data Fetching**: TanStack Query
- **Database**: PostgreSQL with Prisma ORM
- **Icons**: Lucide React

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL database (local or cloud)

### Installation

1. **Clone the repository** (or navigate to the project directory)

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   Create a `.env` file in the root directory:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/vetmed?schema=public"
   ```

4. **Set up the database**:
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```

5. **Ingest initial data**:
   - Start the development server: `npm run dev`
   - Navigate to `/admin/manage`
   - Click "Ingest from Official Source" to fetch and import the CSV data

6. **Run the development server**:
   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
├── app/
│   ├── api/
│   │   ├── products/          # Product search and details API
│   │   ├── filters/           # Filter options API
│   │   └── admin/             # Admin APIs (ingest, stats)
│   ├── admin/
│   │   └── manage/            # Admin management page
│   ├── layout.tsx             # Root layout with providers
│   ├── page.tsx               # Main search page
│   └── providers.tsx           # TanStack Query provider
├── components/
│   ├── ui/                    # Shadcn UI components
│   ├── product-dialog.tsx     # Product detail modal
│   ├── theme-provider.tsx     # Theme provider
│   └── theme-toggle.tsx       # Theme switcher
├── lib/
│   ├── prisma.ts              # Prisma client instance
│   └── csv-parser.ts          # CSV parsing utility
└── prisma/
    └── schema.prisma           # Database schema
```

## Usage

### Searching Products

1. Use the search bar to search by product name
2. Apply filters using the dropdown menus:
   - **Doeldieren**: Target species (e.g., Honden, Katten)
   - **Werkzame Stoffen**: Active ingredients
   - **Farmaceutische Vorm**: Pharmaceutical form
   - **Toedieningsweg**: Administration route
   - **Afleverstatus**: Availability/prescription status
3. Click on any product card to view full details
4. Use "Load More" for pagination

### Admin Functions

Navigate to `/admin/manage` to:

- **View database statistics**: Total products, ingredients, last update time
- **Upload CSV file**: Manually upload a CSV file
- **Ingest from URL**: Fetch and ingest CSV from a custom URL
- **Ingest from default**: Fetch from the official source URL

## CSV Format

The application expects CSV files with pipe (`|`) delimiters and the following columns:

- REGISTRATIENUMMER (primary key)
- PRODUCTNAAM
- WERKZAME STOFFEN (can contain multiple values separated by `#`)
- DOELDIEREN (can contain multiple values separated by `#`)
- And other fields as defined in the Prisma schema

## Database Schema

- **Product**: Main product information
- **ActiveIngredient**: Active ingredients linked to products (many-to-one)

## Development

### Database Migrations

```bash
# Create a new migration
npx prisma migrate dev --name migration_name

# Apply migrations
npx prisma migrate deploy

# View database in Prisma Studio
npx prisma studio
```

### Building for Production

```bash
npm run build
npm start
```

## Future Enhancements

- [ ] Authentication for admin routes
- [ ] Automated cron jobs for CSV updates
- [ ] Export functionality
- [ ] Advanced analytics
- [ ] Multi-language support
- [ ] Mobile app

## License

This project is for educational/demonstration purposes.

## Data Source

Data is sourced from the official Dutch veterinary medicines database:
https://www.diergeneesmiddeleninformatiebank.nl/
