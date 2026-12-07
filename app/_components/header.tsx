import Categories from "./menu/_components/categories";
import HeaderBar from "./header_bar";

/** App header; the menu categories are loaded on the server and handed to the interactive bar. */
const Header = () => <HeaderBar menuCategories={<Categories />} />;

export default Header;
