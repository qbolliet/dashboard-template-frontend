import React from 'react';
import LinkCard from '@/components/ui/LinkCard/LinkCard';
import CardGrid from '@/components/ui/CardGrid/CardGrid';
import './LinkCardsSection.scss';

/**
 * Section displaying multiple link cards in a responsive grid layout.
 *
 * @param {Object} props - Component props
 * @param {Array<Object>} props.cards - One `{id, image, title, description, link}` per
 *   card; `id` is the React key, the other fields are `<LinkCard>` props.
 * @param {number} [props.cardsPerRow=3] - Number of cards per row on desktop
 * @param {string} [props.title] - Optional section title
 * @param {string} [props.description] - Optional section description
 * @param {string} [props.className] - Additional CSS classes
 */
const LinkCardsSection = ({
  cards = [],
  cardsPerRow = 3,
  title,
  description,
  className = '',
  ...props
}) => {
  return (
    <section className={`link-cards-section ${className}`} {...props}>
      {/* En-tête de section optionnel */}
      {(title || description) && (
        <header className="link-cards-section__header">
          {title && <h2 className="link-cards-section__title">{title}</h2>}
          {description && <p className="link-cards-section__description">{description}</p>}
        </header>
      )}

      {/* Grille de cartes mutualisée ; le responsive propre à la section est posé en CSS */}
      <CardGrid perRow={cardsPerRow}>
        {cards.map((card) => (
          <LinkCard
            key={card.id}
            image={card.image}
            title={card.title}
            description={card.description}
            link={card.link}
          />
        ))}
      </CardGrid>
    </section>
  );
};

export default LinkCardsSection;
