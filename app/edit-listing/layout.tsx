/**
 * EDIT LISTING LAYOUT - MINIMAL LAYOUT TO AVOID HYDRATION ERRORS
 * 
 * PERSONAL IMPLEMENTATION:
 * I created a custom layout for edit-listing to bypass the main app layout
 * This prevents hydration errors from the main layout affecting this page
 */

export default function EditListingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
