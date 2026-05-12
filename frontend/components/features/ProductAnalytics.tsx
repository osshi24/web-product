'use client';

import { useState } from 'react';
import CriteriaScores from '@/components/ui/CriteriaScores';
import ReviewList from '@/components/features/ReviewList';

interface CriteriaScore {
  name: string;
  score: number | null;
  positive_count: number;
  negative_count: number;
}

interface ProductAnalyticsProps {
  productId: string;
  claimedBenefits: string[];
  criteriaScores: CriteriaScore[];
}

export default function ProductAnalytics({
  productId,
  claimedBenefits,
  criteriaScores,
}: ProductAnalyticsProps) {
  const [activeBenefit, setActiveBenefit] = useState<string | undefined>();

  const handleBenefitClick = (name: string) => {
    setActiveBenefit((prev) => (prev === name ? undefined : name));
  };

  return (
    <>
      {criteriaScores.length > 0 && (
        <CriteriaScores
          criteriaScores={criteriaScores}
          activeBenefit={activeBenefit}
          onBenefitClick={handleBenefitClick}
        />
      )}
      <ReviewList
        productId={productId}
        claimedBenefits={claimedBenefits}
        activeBenefit={activeBenefit}
        onClearBenefit={() => setActiveBenefit(undefined)}
      />
    </>
  );
}
