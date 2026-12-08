import { MasterCatalogView } from "@/modules/master/components/master-catalog-view";

export const metadata = {
  title: "Item Catalog | Master Data | Diastika ITSM",
  description: "Manage product models, CI definitions, categories, brands, and vendors.",
};

export default function MasterCatalogPage() {
  return <MasterCatalogView />;
}
