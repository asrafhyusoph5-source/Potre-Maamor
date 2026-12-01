import React, { useEffect, useState } from 'react';
import { addDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { ArrowRight, CheckCircle2, Heart, ShieldCheck, Star, X } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { PageRoute, Product, ProductReview } from '../types/heritage';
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
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<'story' | 'care' | 'reviews'>('story');
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [canReview, setCanReview] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!product) return;
    const defaults: Record<string, string> = {};
    product.variants.forEach((v) => {
      if (v.options.length > 0) defaults[v.label] = v.options[0];
    });
    setSelectedVariants(defaults);
    setActiveTab('story');
    setSelectedImageIdx(0);

    // Load approved reviews
    getDocs(
      query(
        collection(db, 'reviews'),
        where('productId', '==', product.id),
        where('approved', '==', true)
      )
    )
      .then((snap) => {
        setReviews(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductReview, 'id'>) }))
        );
      })
      .catch(() => setReviews([]));

    // Check if logged-in customer has ordered this product
    if (user) {
      getDocs(query(collection(db, 'orders'), where('userId', '==', user.uid)))
        .then((snap) => {
          const ordered = snap.docs.some((d) => {
            const data = d.data();
            return (
              data.status !== 'cancelled' &&
              Array.isArray(data.items) &&
              data.items.some((item: { productId?: string }) => item.productId === product.id)
            );
          });
          setCanReview(ordered);
        })
        .catch(() => setCanReview(false));
    } else {
      setCanReview(false);
    }
  }, [product, user]);

  if (!product) return null;

  const galleryImages =
    product.images && product.images.length > 0 ? product.images : [product.image];
  const displayImage = galleryImages[selectedImageIdx] || product.image;

  const hasSale =
    typeof product.salePricePhp === 'number' &&
    product.salePricePhp > 0 &&
    product.salePricePhp < product.pricePhp;

  const stockCount = typeof product.stock === 'number' ? product.stock : product.inStock ? 10 : 0;
  const threshold = typeof product.lowStockThreshold === 'number' ? product.lowStockThreshold : 5;
  const outOfStock = stockCount <= 0;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !comment.trim()) return;
    setSubmittingReview(true);
    try {
      await addDoc(collection(db, 'reviews'), {
        productId: product.id,
        productName: product.name,
        userId: user.uid,
        userName: profile.name,
        rating,
        comment: comment.trim(),
        approved: false,
        createdAt: new Date().toISOString(),
      });
      setComment('');
      showToast('Review submitted for curatorial approval. Shukran!', 'success');
    } catch {
      showToast('Could not submit review right now.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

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
            <div className="space-y-3">
              <HeritageImage
                src={displayImage}
                alt={product.alt}
                fallbackTitle={product.name}
                motif={product.svgMotif}
                aspectClass="aspect-[4/3]"
                className="rounded-lg border border-[#D4A437]/35"
              />
              {galleryImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto">
                  {galleryImages.map((img, i) => (
                    <button
                      key={`${img}-${i}`}
                      type="button"
                      onClick={() => setSelectedImageIdx(i)}
                      className={`w-16 h-12 rounded overflow-hidden border-2 cursor-pointer ${
                        selectedImageIdx === i ? 'border-[#D4A437]' : 'border-transparent opacity-70'
                      }`}
                    >
                      <HeritageImage
                        src={img}
                        alt={`${product.name} view ${i + 1}`}
                        fallbackTitle={product.name}
                        aspectClass="aspect-[4/3]"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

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
              <div className="flex items-baseline gap-3">
                <span className="text-xl font-semibold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B]">
                  ₱{(hasSale ? product.salePricePhp! : product.pricePhp).toLocaleString()}
                </span>
                {hasSale && (
                  <span className="text-sm line-through tabular-nums text-[#5C3A3F] dark:text-[#F5EBD6]/60">
                    ₱{product.pricePhp.toLocaleString()}
                  </span>
                )}
                {outOfStock ? (
                  <span className="text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B]">Sold out</span>
                ) : stockCount <= threshold ? (
                  <span className="text-xs font-semibold text-[#B45309] dark:text-[#F2C96B]">
                    Only {stockCount} left
                  </span>
                ) : null}
              </div>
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
                disabled={outOfStock}
                onClick={() => {
                  onAddToCart(product, selectedVariants);
                  onClose();
                }}
                className="flex-1 py-3 px-5 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] disabled:opacity-50 text-[#FBF4E4] font-semibold text-sm border border-[#D4A437] transition-colors cursor-pointer"
              >
                {outOfStock ? 'Sold out' : 'Add to Heritage Bag'}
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

            {/* Story / Care / Reviews Tabs */}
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
                <button
                  type="button"
                  onClick={() => setActiveTab('reviews')}
                  className={`pb-2 text-xs font-semibold border-b-2 cursor-pointer tabular-nums ${
                    activeTab === 'reviews'
                      ? 'border-[#8B0F1F] dark:border-[#F2C96B] text-[#8B0F1F] dark:text-[#F2C96B]'
                      : 'border-transparent text-[#5C3A3F] dark:text-[#F5EBD6]/70'
                  }`}
                >
                  Reviews ({reviews.length})
                </button>
              </div>

              {activeTab === 'story' && (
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
              )}

              {activeTab === 'care' && (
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

              {activeTab === 'reviews' && (
                <div className="space-y-4 text-xs">
                  {reviews.length === 0 ? (
                    <p className="text-[#5C3A3F] dark:text-[#F5EBD6]/75">
                      No published reviews for this piece yet.
                    </p>
                  ) : (
                    <div className="space-y-3 max-h-40 overflow-y-auto pr-1">
                      {reviews.map((rev) => (
                        <div key={rev.id} className="p-3 rounded border border-[#D4A437]/25 bg-[#F5EBD6]/70 dark:bg-[#3A080F]/60">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">{rev.userName}</span>
                            <span className="inline-flex items-center gap-0.5 text-[#D4A437]">
                              {Array.from({ length: rev.rating }).map((_, idx) => (
                                <Star key={idx} className="w-3 h-3 fill-current" />
                              ))}
                            </span>
                          </div>
                          <p className="mt-1 text-[#3D1218]/90 dark:text-[#F5EBD6]/85">{rev.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {canReview ? (
                    <form onSubmit={handleSubmitReview} className="space-y-2 pt-2 border-t border-[#D4A437]/25">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">Leave a verified patron review</span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setRating(n)}
                              aria-label={`Rate ${n} stars`}
                              className="cursor-pointer"
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  n <= rating ? 'text-[#D4A437] fill-current' : 'text-[#D4A437]/30'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                      <textarea
                        rows={2}
                        required
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Share how the craftsmanship felt..."
                        className="w-full px-3 py-2 rounded border border-[#D4A437]/40 bg-white dark:bg-[#1A0306] text-xs"
                      />
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="px-4 py-2 rounded bg-[#8B0F1F] text-[#FBF4E4] font-semibold text-xs cursor-pointer"
                      >
                        {submittingReview ? 'Submitting...' : 'Submit Review'}
                      </button>
                    </form>
                  ) : (
                    <p className="text-[11px] text-[#5C3A3F] dark:text-[#F5EBD6]/70">
                      Verified customers who ordered this piece may submit a review.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
