import { Figtree } from 'next/font/google';
import 'katex/dist/katex.min.css';
import './globals.css';

const font = Figtree({ subsets: ['latin'] });
export const metadata = { title: 'Distribution grapher' };

export default function Layout({ children }) {
  return <html lang="en"><body className={font.className}>{children}</body></html>;
}
