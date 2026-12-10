type PageHeroProps = {
  title: string;
  subtitle?: string;
  image?: string;
};

export function PageHero({ title, subtitle, image }: PageHeroProps) {
  return (
    <section className="page-hero">
      <div className="container">
        <div className={`page-hero__box${image ? " page-hero__box--image" : ""}`}>
          {image && <img src={image} alt="" className="page-hero__img" />}
          <div className="page-hero__text">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
