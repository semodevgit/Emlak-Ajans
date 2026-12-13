import { ListingEdit } from '@/components/admin/screens/ListingEdit';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ListingEdit id={id} />;
}
