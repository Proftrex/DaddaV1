import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  getRegions, 
  getProvincesByRegion, 
  getMunicipalitiesByProvince, 
  getBarangaysByMunicipality 
} from "@/data/philippine-locations";

interface PhilippineAddressFormProps {
  defaultValues?: {
    region?: string;
    province?: string;
    municipality?: string;
    barangay?: string;
    houseNumberStreet?: string;
  };
  onAddressChange?: (address: {
    region: string;
    province: string;
    municipality: string;
    barangay: string;
    houseNumberStreet: string;
  }) => void;
  required?: boolean;
}

export function PhilippineAddressForm({ 
  defaultValues, 
  onAddressChange, 
  required = false 
}: PhilippineAddressFormProps) {
  const [selectedRegion, setSelectedRegion] = useState(defaultValues?.region || "");
  const [selectedProvince, setSelectedProvince] = useState(defaultValues?.province || "");
  const [selectedMunicipality, setSelectedMunicipality] = useState(defaultValues?.municipality || "");
  const [selectedBarangay, setSelectedBarangay] = useState(defaultValues?.barangay || "");
  const [houseNumberStreet, setHouseNumberStreet] = useState(defaultValues?.houseNumberStreet || "");

  const regions = getRegions();
  const provinces = selectedRegion ? getProvincesByRegion(selectedRegion) : [];
  const municipalities = selectedRegion && selectedProvince 
    ? getMunicipalitiesByProvince(selectedRegion, selectedProvince) 
    : [];
  const barangays = selectedRegion && selectedProvince && selectedMunicipality
    ? getBarangaysByMunicipality(selectedRegion, selectedProvince, selectedMunicipality)
    : [];

  const handleRegionChange = (regionCode: string) => {
    setSelectedRegion(regionCode);
    setSelectedProvince("");
    setSelectedMunicipality("");
    setSelectedBarangay("");
    updateAddress(regionCode, "", "", "", houseNumberStreet);
  };

  const handleProvinceChange = (provinceCode: string) => {
    setSelectedProvince(provinceCode);
    setSelectedMunicipality("");
    setSelectedBarangay("");
    updateAddress(selectedRegion, provinceCode, "", "", houseNumberStreet);
  };

  const handleMunicipalityChange = (municipalityCode: string) => {
    setSelectedMunicipality(municipalityCode);
    setSelectedBarangay("");
    updateAddress(selectedRegion, selectedProvince, municipalityCode, "", houseNumberStreet);
  };

  const handleBarangayChange = (barangay: string) => {
    setSelectedBarangay(barangay);
    updateAddress(selectedRegion, selectedProvince, selectedMunicipality, barangay, houseNumberStreet);
  };

  const handleHouseNumberStreetChange = (value: string) => {
    setHouseNumberStreet(value);
    updateAddress(selectedRegion, selectedProvince, selectedMunicipality, selectedBarangay, value);
  };

  const updateAddress = (region: string, province: string, municipality: string, barangay: string, houseStreet: string) => {
    if (onAddressChange && region && province && municipality && barangay && houseStreet) {
      // Find the actual names instead of codes
      const regionObj = regions.find(r => r.code === region);
      const provinceObj = provinces.find(p => p.code === province);
      const municipalityObj = municipalities.find(m => m.code === municipality);
      
      onAddressChange({
        region: regionObj?.name || region,
        province: provinceObj?.name || province,
        municipality: municipalityObj?.name || municipality,
        barangay: barangay,
        houseNumberStreet: houseStreet
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="region">Region *</Label>
          <Select 
            name="region" 
            value={selectedRegion}
            onValueChange={handleRegionChange}
            required={required}
          >
            <SelectTrigger data-testid="select-region">
              <SelectValue placeholder="Select Region" />
            </SelectTrigger>
            <SelectContent>
              {regions.map((region) => (
                <SelectItem key={region.code} value={region.code}>
                  {region.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="province">Province *</Label>
          <Select 
            name="province" 
            value={selectedProvince}
            onValueChange={handleProvinceChange}
            disabled={!selectedRegion}
            required={required}
          >
            <SelectTrigger data-testid="select-province">
              <SelectValue placeholder="Select Province" />
            </SelectTrigger>
            <SelectContent>
              {provinces.map((province) => (
                <SelectItem key={province.code} value={province.code}>
                  {province.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="municipality">Municipality/City *</Label>
          <Select 
            name="municipality" 
            value={selectedMunicipality}
            onValueChange={handleMunicipalityChange}
            disabled={!selectedProvince}
            required={required}
          >
            <SelectTrigger data-testid="select-municipality">
              <SelectValue placeholder="Select Municipality/City" />
            </SelectTrigger>
            <SelectContent>
              {municipalities.map((municipality) => (
                <SelectItem key={municipality.code} value={municipality.code}>
                  {municipality.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="barangay">Barangay *</Label>
          <Select 
            name="barangay" 
            value={selectedBarangay}
            onValueChange={handleBarangayChange}
            disabled={!selectedMunicipality}
            required={required}
          >
            <SelectTrigger data-testid="select-barangay">
              <SelectValue placeholder="Select Barangay" />
            </SelectTrigger>
            <SelectContent>
              {barangays.map((barangay) => (
                <SelectItem key={barangay} value={barangay}>
                  {barangay}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="houseNumberStreet">House Number/Street *</Label>
        <Input
          id="houseNumberStreet"
          name="houseNumberStreet"
          type="text"
          placeholder="e.g., 123 Main Street, Unit 4B"
          value={houseNumberStreet}
          onChange={(e) => handleHouseNumberStreetChange(e.target.value)}
          required={required}
          data-testid="input-house-street"
        />
      </div>

      {/* Hidden inputs for form submission */}
      <input type="hidden" name="region" value={regions.find(r => r.code === selectedRegion)?.name || ""} />
      <input type="hidden" name="province" value={provinces.find(p => p.code === selectedProvince)?.name || ""} />
      <input type="hidden" name="municipality" value={municipalities.find(m => m.code === selectedMunicipality)?.name || ""} />
      <input type="hidden" name="barangay" value={selectedBarangay} />
    </div>
  );
}