import React from 'react';
import LargeButton from '@/components/ui/LargeButton/LargeButton';
import { withBasePath } from '@/utils/url/withBasePath';
import './Hero.scss';

/**
 * Hero section component for home page
 * Server component for better performance
 * 
 * @param {Object} props - Component props
 * @param {string} props.title - Hero title text
 * @param {string} props.description - Hero description text
 * @param {Object} props.ctaButton - CTA button configuration {text, link}
 * @param {string} [props.backgroundImage] - Background image URL
 * @param {string} [props.className] - Additional CSS classes
 * @param {Object} [props.style] - Inline styles, merged after `--hero-bg-image`
 */
const Hero = ({ 
  title, 
  description, 
  ctaButton, 
  backgroundImage,
  className = '',
  style,
  ...props 
}) => {
  return (
    <section 
      className={`hero ${className}`} 
      style={{
        // url() CSS posée en style inline : elle échappe à next/image, donc le
        // sous-chemin de déploiement doit être ajouté à la main. Une erreur ici ne
        // produit AUCUNE ligne rouge dans l'onglet réseau, juste un fond manquant.
        '--hero-bg-image': backgroundImage ? `url(${withBasePath(backgroundImage)})` : 'none',
        ...style
      }}
      {...props}
    >
      {/* Container principal du contenu */}
      <div className="hero__container">
        {/* En-tête avec titre et description */}
        <header className="hero__header">
          <h1 className="hero__title">{title}</h1>
          <p className="hero__description">{description}</p>
        </header>
        
        {/* Bouton d'action principale */}
        <LargeButton
          href={ctaButton.link}
          text={ctaButton.text}
          className="hero__cta-button"
        />
      </div>
    </section>
  );
};

export default Hero;