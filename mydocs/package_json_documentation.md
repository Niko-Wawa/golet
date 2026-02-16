# Package.json Documentation

<!-- PERSONAL: Documentation for my GoLet project dependencies and configuration -->
<!-- PURPOSE: Document the package.json setup and build process choices -->

## Project Configuration

**PERSONAL**: I configured this package.json for my GoLet rental platform FYP project.

### Project Details
- **Name**: `mvp-boilerplate` (inherited from template, represents my MVP approach)
- **Version**: `0.0.0` (development version)
- **License**: MIT

### Package Manager Choice
**PERSONAL**: I use `pnpm` as my package manager instead of `npm`:
- **Evidence**: `pnpm-lock.yaml` file exists in project root
- **Build Command**: Always use `pnpm build` not `npm run build`
- **Reason**: Better performance and disk space efficiency
- **Reference**: [pnpm Documentation](https://pnpm.io/)

### Key Scripts I Use

#### Development Scripts
- `dev`: Next.js development server with Turbopack for faster builds
- `build`: Production build (use with `pnpm build`)
- `start`: Production server
- `static`: Build without linting (faster for testing)

#### Testing Scripts
- `test`: Jest test runner
- `test:watch`: Jest in watch mode
- `test:coverage`: Generate test coverage reports

#### Supabase Scripts (PERSONAL)
I added these for local Supabase development:
- `supabase:start`: Start local Supabase instance
- `supabase:stop`: Stop local Supabase
- `supabase:reset`: Reset local database
- `supabase:generate-types`: Generate TypeScript types from database

#### Stripe Scripts (PERSONAL)
For payment integration testing:
- `stripe:login`: Authenticate with Stripe CLI
- `stripe:listen`: Listen for webhooks during development

### Major Dependencies I Chose

#### Core Framework
- **Next.js 15.4.6**: React framework for my web application
- **React 19.0.0**: Latest React for modern features
- **TypeScript**: Type safety throughout the project

#### Mobile Development
- **Capacitor 7.4.4**: Cross-platform mobile app framework
- **@capacitor/android**: Android platform integration

#### Backend & Database
- **Supabase**: Backend-as-a-Service for authentication, database, storage
- **@supabase/ssr**: Server-side rendering support

#### UI & Styling
- **shadcn/ui**: Component library built on Radix UI
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library

#### Forms & Validation
- **React Hook Form**: Form handling library
- **Zod**: Schema validation
- **@hookform/resolvers**: Integration between RHF and Zod

#### Payment Processing
- **Stripe**: Payment processing for rental transactions

#### Maps & Location
- **Mapbox GL**: Interactive maps for property locations

#### Development Tools
- **ESLint**: Code linting
- **Prettier**: Code formatting
- **Jest**: Testing framework

## Build Process Notes

### Successful Build
**PERSONAL**: After fixing compilation errors, I successfully built the project:
```bash
pnpm build  # Completed successfully with static export
```

### Build Optimizations
- Bundle sizes optimized (largest route: /listroom at 434 kB)
- Static optimization working for most pages
- Turbopack enabled for faster development builds

## References
- [Next.js Documentation](https://nextjs.org/docs)
- [pnpm Documentation](https://pnpm.io/)
- [Capacitor Documentation](https://capacitorjs.com/)
- [Supabase Documentation](https://supabase.com/docs)
- [shadcn/ui Documentation](https://ui.shadcn.com/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)