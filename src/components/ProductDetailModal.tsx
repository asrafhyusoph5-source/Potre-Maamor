import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Heart, ShieldCheck, X } from 'lucide-react';
import { PageRoute, Product } from '../types/heritage';
import { HeritageImage } from './HeritageImage';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, selectedVariants: Record<string, string>) => void;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  onNavigate: (page: PageRoute, slug?: string) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onAddToCart,
  isWishlisted,
  onToggleWishlist,
  onNavigate,
}) => {
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<'story' | 'care'>('story');

  useEffect(() => {
    if (!product) return;
    const defaults: Record<string, string> = {};
    product.variants.forEach((v) => {
      if (v.options.length > 0) defaults[v.label] = v.options[0];
    });
    setSelectedVariants(defaults);
    setActiveTab('story');
  }, [product]);

  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div className="my-8 max-w-4xl w-full rounded-xl overflow-hidden bg-[#FBF4E4] dark:bg-[#2A070C] text-[#2A070C] dark:text-[#F5F1EA] border border-[#D4A437]/50 shadow-2xl">
        <div className="px-6 py-4 border-b border-[#D4A437]/30 flex items-center justify-between bg-[#4A0A12] text-[#FBF4E4]">
          <span className="text-xs uppercase tracking-widest text-[#F2C96B]">
            {product.category} · {product.artisanOrigin}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="p-1.5 rounded hover:bg-[#8B0F1F] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left Visual */}
          <div className="md:col-span-6 p-6 bg-[#F5EBD6] dark:bg-[#230408] flex flex-col justify-between gap-4">
            <HeritageImage
              src={product.image}
              alt={product.alt}
              fallbackTitle={product.name}
              motif={product.svgMotif}
              aspectClass="aspect-[4/3]"
              className="rounded-lg border border-[#D4A437]/35"
            />
            <div className="p-4 rounded-lg border border-[#D4A437]/30 bg-[#FBF4E4] dark:bg-[#3A080F] text-xs space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-[#8B0F1F] dark:text-[#F2C96B]">
                <ShieldCheck className="w-4 h-4 text-[#1E7F74]" />
                <span>Made by Maranao Hands · Authenticity Card Included</span>
              </div>
              <p className="text-[#5C3A3F] dark:text-[#F5EBD6]/80">{product.artisanCredit}</p>
            </div>
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="md:col-span-6 p-6 sm:p-8 space-y-5">
            <div className="space-y-1.5">
              {product.badge && (
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1E7F74] dark:text-[#F2C96B]">
                  {product.badge}
                </p>
              )}
              <h2 className="font-display text-2xl sm:text-3xl text-[#2A070C] dark:text-[#FBF4E4]">
                {product.name}
              </h2>
              <p className="text-xl font-semibold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B]">
                ₱{product.pricePhp.toLocaleString()}
              </p>
            </div>

            <p className="text-sm text-[#3D1218]/90 dark:text-[#F5EBD6]/85 leading-relaxed">
              {product.shortLine}
            </p>

            {/* Variant Selectors */}
            <div className="space-y-3">
              {product.variants.map((variant) => (
                <div key={variant.label} className="space-y-1.5">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[#5C3A3F] dark:text-[#F5EBD6]/75">
                    {variant.label}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {variant.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setSelectedVariants((prev) => ({ ...prev, [variant.label]: opt }))
                        }
                        className={`px-3 py-1.5 rounded text-xs font-medium border cursor-pointer transition-colors ${
                          selectedVariants[variant.label] === opt
                            ? 'bg-[#8B0F1F] text-[#FBF4E4] border-[#D4A437]'
                            : 'border-[#D4A437]/40 hover:border-[#D4A437]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  onAddToCart(product, selectedVariants);
                  onClose();
                }}
                className="flex-1 py-3 px-5 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] text-[#FBF4E4] font-semibold text-sm border border-[#D4A437] transition-colors cursor-pointer"
              >
                Add to Heritage Bag
              </button>
              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                className={`p-3 rounded-md border cursor-pointer transition-colors ${
                  isWishlisted
                    ? 'bg-[#8B0F1F] text-[#F2C96B] border-[#D4A437]'
                    : 'border-[#D4A437]/45 hover:border-[#D4A437]'
                }`}
              >
                <Heart className="w-5 h-5" fill={isWishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>

            {/* Story Behind This / Care Tabs */}
            <div className="pt-4 border-t border-[#D4A437]/30 space-y-3">
              <div className="flex gap-4 border-b border-[#D4A437]/20">
                <button
                  type="button"
                  onClick={() => setActiveTab('story')}
                  className={`pb-2 text-xs font-semibold border-b-2 cursor-pointer ${
                    activeTab === 'story'
                      ? 'border-[#8B0F1F] dark:border-[#F2C96B] text-[#8B0F1F] dark:text-[#F2C96B]'
                      : 'border-transparent text-[#5C3A3F] dark:text-[#F5EBD6]/70'
                  }`}
                >
                  The Story Behind This
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('care')}
                  className={`pb-2 text-xs font-semibold border-b-2 cursor-pointer ${
                    activeTab === 'care'
                      ? 'border-[#8B0F1F] dark:border-[#F2C96B] text-[#8B0F1F] dark:text-[#F2C96B]'
                      : 'border-transparent text-[#5C3A3F] dark:text-[#F5EBD6]/70'
                  }`}
                >
                  Care &amp; Provenance
                </button>
              </div>

              {activeTab === 'story' ? (
                <div className="space-y-2.5 text-xs leading-relaxed text-[#3D1218]/90 dark:text-[#F5EBD6]/85">
                  <p>{product.culturalStory}</p>
                  <p>
                    <strong>Motif Meaning:</strong> {product.motifMeaning}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate('culture', product.cultureSlug);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B] hover:underline pt-1 cursor-pointer"
                  >
                    <span>{product.cultureLinkLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2 text-xs leading-relaxed text-[#3D1218]/90 dark:text-[#F5EBD6]/85">
                  <p>
                    <strong>Care Instructions:</strong> {product.careInstructions}
                  </p>
                  {product.halalCertified && (
                    <p className="inline-flex items-center gap-1.5 text-[#1E7F74] dark:text-[#F2C96B] font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>100% Halal, alcohol-free &amp; plant-derived formulation</span>
                    </p>
                  )}
                  <p>
                    <strong>Returns &amp; Shipping:</strong> Free Philippine delivery over ₱3,500 · 14-day return/exchange guarantee on unused pieces.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
