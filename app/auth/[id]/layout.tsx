import { AuthState } from '@/utils/types';

export function generateStaticParams() {
  return Object.values(AuthState).map((state) => ({
    id: state,
  }));
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
