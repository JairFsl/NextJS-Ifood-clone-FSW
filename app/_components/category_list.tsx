import { getCategories } from "@/app/_lib/category";
import CategoryItem from "./category_item";

const CategoryList = async () => {
  const categories = await getCategories();

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
      {categories.map((category) => (
        <CategoryItem key={category.id} category={category} />
      ))}
    </div>
  );
};

export default CategoryList;
