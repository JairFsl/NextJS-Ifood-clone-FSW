import Image from "next/image";

interface BannerProps {
  url: string;
  alt: string;
  priority?: boolean;
}

const Banner = ({ url, alt, priority }: BannerProps) => {
  return (
    <Image
      src={url}
      alt={alt}
      height={0}
      width={0}
      className="aspect-[7/3] h-auto max-h-72 w-full object-contain"
      sizes="(min-width: 768px) 672px, 100vw"
      priority={priority}
    />
  );
};

export default Banner;
