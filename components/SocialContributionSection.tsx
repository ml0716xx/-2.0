
import React from 'react';
import { Leaf, Cloud, TreePine, Fuel } from 'lucide-react';

const SocialContributionSection: React.FC = () => {
  return (
    <div className="apple-card p-5 flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Leaf className="w-5 h-5 text-ds-primary-text" />
        <h2 className="text-ds-h2 font-semibold text-ds-text-primary">社会贡献</h2>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* CO2 */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-ds-card p-4 group hover:shadow-ds-2 transition-all duration-300">
          <Cloud className="absolute -bottom-6 -right-6 w-32 h-32 text-blue-200/40 group-hover:scale-110 transition-transform duration-500" />
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 bg-ds-info rounded-ds-block text-white shadow-ds-2 shadow-ds-1-200">
              <Cloud className="w-4 h-4" />
            </div>
            <span className="text-ds-secondary font-semibold text-ds-text-secondary">等效减排</span>
          </div>
          <div className="text-ds-display font-semibold text-ds-info-text mb-1">689.21 <span className="text-ds-secondary font-normal">kg</span></div>
          <div className="text-ds-secondary text-ds-text-tertiary">二氧化碳减排量</div>
        </div>

        {/* Trees */}
        <div className="relative overflow-hidden bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 rounded-ds-card p-4 group hover:shadow-ds-2 transition-all duration-300">
          <TreePine className="absolute -bottom-6 -right-6 w-32 h-32 text-emerald-200/40 group-hover:scale-110 transition-transform duration-500" />
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 bg-ds-primary rounded-ds-block text-white shadow-ds-2 shadow-ds-1-200">
              <TreePine className="w-4 h-4" />
            </div>
            <span className="text-ds-secondary font-semibold text-ds-text-secondary">等效植树</span>
          </div>
          <div className="text-ds-display font-semibold text-ds-primary-text mb-1">821 <span className="text-ds-secondary font-normal">棵</span></div>
          <div className="text-ds-secondary text-ds-text-tertiary">相当于植树数量</div>
        </div>

        {/* Coal */}
        <div className="relative overflow-hidden bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-100 rounded-ds-card p-4 group hover:shadow-ds-2 transition-all duration-300">
          <Fuel className="absolute -bottom-6 -right-6 w-32 h-32 text-orange-200/40 group-hover:scale-110 transition-transform duration-500" />
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 bg-ds-warning rounded-ds-block text-white shadow-ds-2 shadow-orange-200">
              <Fuel className="w-4 h-4" />
            </div>
            <span className="text-ds-secondary font-semibold text-ds-text-secondary">等效节煤</span>
          </div>
          <div className="text-ds-display font-semibold text-orange-600 mb-1">312.31 <span className="text-ds-secondary font-normal">kg</span></div>
          <div className="text-ds-secondary text-ds-text-tertiary">标准煤节约量</div>
        </div>
      </div>
    </div>
  );
};

export default SocialContributionSection;
