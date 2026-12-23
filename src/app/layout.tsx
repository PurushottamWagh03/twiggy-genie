import type {Metadata} from 'next';import './globals.css';
export const metadata:Metadata={title:'Twiggy Genie — Food, thoughtfully ordered',description:'AI-powered food discovery and safe ordering.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
