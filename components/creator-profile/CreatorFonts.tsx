/**
 * Load Bodoni Moda + Inter without next/font.
 * Vercel's next/font Google loader failed on these families during the preview build.
 */
export default function CreatorFonts({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;1,6..96,400&family=Inter:wght@300;400;500&display=swap"
        rel="stylesheet"
      />
      {children}
    </>
  );
}
