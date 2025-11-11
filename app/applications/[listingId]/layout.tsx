export async function generateStaticParams() {
  // For static export, we need to return at least one param
  // The actual routing will be handled client-side
  return [{ listingId: 'placeholder' }];
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
