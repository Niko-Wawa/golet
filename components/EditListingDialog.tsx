/**
 * EDIT LISTING DIALOG - COMPREHENSIVE
 * Full edit with images, videos, and all fields
 */
'use client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/components/ui/use-toast';
import { useState, useEffect } from 'react';
import { updateListing } from '@/utils/supabase/listings';
import { createClient } from '@/utils/supabase/client';
import { Loader2, Upload, X } from 'lucide-react';
import Image from 'next/image';
import { PROPERTY_TYPE_ENUM_VALUES, ROOM_TYPE_ENUM_VALUES, AMENITY_TYPE_ENUM_VALUES, BER_RATING_ENUM_VALUES, RENT_FREQUENCY_ENUM_VALUES, LEASE_DURATION_ENUM_VALUES, NEARBY_FACILITY_ENUM_VALUES } from '@/schemas/listing';

const IRISH_COUNTIES = ["Antrim", "Armagh", "Carlow", "Cavan", "Clare", "Cork", "Derry", "Donegal", "Down", "Dublin", "Fermanagh", "Galway", "Kerry", "Kildare", "Kilkenny", "Laois", "Leitrim", "Limerick", "Longford", "Louth", "Mayo", "Meath", "Monaghan", "Offaly", "Roscommon", "Sligo", "Tipperary", "Tyrone", "Waterford", "Westmeath", "Wexford", "Wicklow"];

interface EditListingDialogProps {
  listing: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function EditListingDialog({ listing, open, onOpenChange, onSuccess }: EditListingDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [propertyName, setPropertyName] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [roomType, setRoomType] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [rentFrequency, setRentFrequency] = useState('');
  const [leaseDuration, setLeaseDuration] = useState('');
  const [address, setAddress] = useState('');
  const [apartmentNumber, setApartmentNumber] = useState('');
  const [city, setCity] = useState('');
  const [county, setCounty] = useState('');
  const [eircode, setEircode] = useState('');
  const [size, setSize] = useState('');
  const [berRating, setBerRating] = useState('');
  const [berCertNumber, setBerCertNumber] = useState('');
  const [securityDeposit, setSecurityDeposit] = useState('');
  const [currentMales, setCurrentMales] = useState('0');
  const [currentFemales, setCurrentFemales] = useState('0');
  const [houseRules, setHouseRules] = useState('');
  const [ensuite, setEnsuite] = useState(false);
  const [pets, setPets] = useState(false);
  const [ownerOccupied, setOwnerOccupied] = useState(false);
  const [available, setAvailable] = useState(true);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [existingVideos, setExistingVideos] = useState<string[]>([]);
  const [newImageFiles, setNewImageFiles] = useState<File[]>([]);
  const [newVideoFiles, setNewVideoFiles] = useState<File[]>([]);

  useEffect(() => {
    if (listing) {
      setPropertyName(listing.property_name || listing.title || '');
      setPropertyType(listing.property_type || PROPERTY_TYPE_ENUM_VALUES[0]);
      setRoomType(listing.room_type || ROOM_TYPE_ENUM_VALUES[0]);
      setDescription(listing.description || '');
      setPrice(String(listing.price || listing.monthly_rent || ''));
      setRentFrequency(listing.rent_frequency || RENT_FREQUENCY_ENUM_VALUES[0]);
      setLeaseDuration(listing.lease_duration || LEASE_DURATION_ENUM_VALUES[0]);
      setAddress(listing.address || '');
      setApartmentNumber(listing.apartment_number || '');
      setCity(listing.city || '');
      setCounty(listing.county || '');
      setEircode(listing.eircode || '');
      setSize(String(listing.size || ''));
      setBerRating(listing.ber_rating || BER_RATING_ENUM_VALUES[0]);
      setBerCertNumber(listing.ber_cert_number || '');
      setSecurityDeposit(String(listing.security_deposit || ''));
      setCurrentMales(String(listing.current_males || 0));
      setCurrentFemales(String(listing.current_females || 0));
      setHouseRules(listing.house_rules || '');
      setEnsuite(listing.ensuite || false);
      setPets(listing.pets || false);
      setOwnerOccupied(listing.owner_occupied || false);
      setAvailable(listing.available !== false);
      setSelectedAmenities(listing.amenities || []);
      setSelectedFacilities(listing.nearby_facilities || []);
      setExistingImages(listing.images || []);
      setExistingVideos(listing.videos || []);
    }
  }, [listing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      // Upload new images to Supabase Storage
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const newImageUrls: string[] = [];
      for (const file of newImageFiles) {
        try {
          const fileExt = file.name.split('.').pop();
          const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
          
          const { error: uploadError } = await supabase.storage
            .from('listings')
            .upload(fileName, file, { cacheControl: '3600', upsert: false });
          
          if (uploadError) throw uploadError;
          
          const { data: { publicUrl } } = supabase.storage
            .from('listings')
            .getPublicUrl(fileName);
          
          newImageUrls.push(publicUrl);
        } catch (error) {
          console.error('Error uploading image:', error);
          throw new Error(`Failed to upload image: ${error instanceof Error ? error.message : String(error)}`);
        }
      }

      // Upload new videos
      const newVideoUrls: string[] = [];
      for (const file of newVideoFiles) {
        try {
          const fileExt = file.name.split('.').pop();
          const fileName = `${user.id}/videos/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
          
          const { error: uploadError } = await supabase.storage
            .from('listings')
            .upload(fileName, file, { cacheControl: '3600', upsert: false });
          
          if (uploadError) throw uploadError;
          
          const { data: { publicUrl } } = supabase.storage
            .from('listings')
            .getPublicUrl(fileName);
          
          newVideoUrls.push(publicUrl);
        } catch (error) {
          console.error('Error uploading video:', error);
          throw new Error(`Failed to upload video: ${error instanceof Error ? error.message : String(error)}`);
        }
      }

      const updates = {
        property_name: propertyName,
        title: propertyName,
        property_type: propertyType,
        room_type: roomType,
        description,
        price: parseFloat(price) || 0,
        monthly_rent: parseFloat(price) || 0,
        rent_frequency: rentFrequency,
        lease_duration: leaseDuration,
        address,
        apartment_number: apartmentNumber,
        city,
        county,
        eircode,
        size: size ? parseFloat(size) : null,
        ber_rating: berRating,
        ber_cert_number: berCertNumber,
        security_deposit: securityDeposit ? parseFloat(securityDeposit) : null,
        current_males: parseInt(currentMales) || 0,
        current_females: parseInt(currentFemales) || 0,
        house_rules: houseRules,
        ensuite,
        pets,
        owner_occupied: ownerOccupied,
        available,
        amenities: selectedAmenities,
        nearby_facilities: selectedFacilities,
        images: [...existingImages, ...newImageUrls],
        videos: [...existingVideos, ...newVideoUrls],
        updated_at: new Date().toISOString(),
      };
      await updateListing(listing.id, updates);
      toast({ title: 'Success!', description: 'Your listing has been updated successfully.', variant: 'default' });
      onSuccess();
    } catch (error) {
      console.error('Error updating listing:', error);
      toast({ title: 'Error', description: error instanceof Error ? error.message : 'Failed to update listing. Please try again.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities(prev => prev.includes(amenity) ? prev.filter(a => a !== amenity) : [...prev, amenity]);
  };

  const toggleFacility = (facility: string) => {
    setSelectedFacilities(prev => prev.includes(facility) ? prev.filter(f => f !== facility) : [...prev, facility]);
  };

  const removeImage = (index: number) => {
    setExistingImages(prev => prev.filter((_, i) => i !== index));
  };

  const removeVideo = (index: number) => {
    setExistingVideos(prev => prev.filter((_, i) => i !== index));
  };

  const handleNewImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setNewImageFiles(prev => [...prev, ...files]);
    }
  };

  const handleNewVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setNewVideoFiles(prev => [...prev, ...files]);
    }
  };

  const removeNewImage = (index: number) => {
    setNewImageFiles(prev => prev.filter((_, i) => i !== index));
  };

  const removeNewVideo = (index: number) => {
    setNewVideoFiles(prev => prev.filter((_, i) => i !== index));
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Listing</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Basic Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><Label>Property Name *</Label><Input value={propertyName} onChange={(e) => setPropertyName(e.target.value)} required /></div>
              <div><Label>Property Type *</Label><Select value={propertyType} onValueChange={setPropertyType}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{PROPERTY_TYPE_ENUM_VALUES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Room Type *</Label><Select value={roomType} onValueChange={setRoomType}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{ROOM_TYPE_ENUM_VALUES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Size (m²)</Label><Input type="number" value={size} onChange={(e) => setSize(e.target.value)} /></div>
            </div>
            <div><Label>Description *</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} required /></div>
          </div>
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Pricing</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div><Label>Rent (€) *</Label><Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} required /></div>
              <div><Label>Frequency *</Label><Select value={rentFrequency} onValueChange={setRentFrequency}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{RENT_FREQUENCY_ENUM_VALUES.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Security Deposit (€)</Label><Input type="number" value={securityDeposit} onChange={(e) => setSecurityDeposit(e.target.value)} /></div>
            </div>
            <div><Label>Lease Duration</Label><Select value={leaseDuration} onValueChange={setLeaseDuration}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{LEASE_DURATION_ENUM_VALUES.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select></div>
          </div>
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Location</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2"><Label>Address *</Label><Input value={address} onChange={(e) => setAddress(e.target.value)} required /></div>
              <div><Label>Apartment Number</Label><Input value={apartmentNumber} onChange={(e) => setApartmentNumber(e.target.value)} /></div>
              <div><Label>City *</Label><Input value={city} onChange={(e) => setCity(e.target.value)} required /></div>
              <div><Label>County *</Label><Select value={county} onValueChange={setCounty}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{IRISH_COUNTIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Eircode</Label><Input value={eircode} onChange={(e) => setEircode(e.target.value.toUpperCase())} /></div>
              <div><Label>BER Rating</Label><Select value={berRating} onValueChange={setBerRating}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{BER_RATING_ENUM_VALUES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>BER Cert Number</Label><Input value={berCertNumber} onChange={(e) => setBerCertNumber(e.target.value)} /></div>
            </div>
          </div>
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Images & Videos</h3>
            {existingImages.length > 0 && (
              <div>
                <Label>Current Images</Label>
                <div className="grid grid-cols-3 md:grid-cols-4 gap-2 mt-2">
                  {existingImages.map((img, i) => (
                    <div key={i} className="relative group">
                      <Image src={img} alt={`Image ${i + 1}`} width={100} height={100} className="rounded object-cover w-full h-24" />
                      <Button type="button" size="sm" variant="destructive" className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100" onClick={() => removeImage(i)}><X className="h-3 w-3" /></Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div>
              <Label>Add New Images</Label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center mt-2">
                <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                <Label htmlFor="new-images" className="cursor-pointer text-blue-600 hover:text-blue-500 text-sm">Click to upload images</Label>
                <Input id="new-images" type="file" multiple accept="image/*" className="hidden" onChange={handleNewImageUpload} />
                <p className="text-xs text-gray-500 mt-1">PNG, JPG, GIF up to 10MB each</p>
              </div>
              {newImageFiles.length > 0 && (
                <div className="grid grid-cols-3 md:grid-cols-4 gap-2 mt-2">
                  {newImageFiles.map((file, i) => (
                    <div key={i} className="relative group">
                      <img src={URL.createObjectURL(file)} alt={file.name} className="rounded object-cover w-full h-24" />
                      <Button type="button" size="sm" variant="destructive" className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100" onClick={() => removeNewImage(i)}><X className="h-3 w-3" /></Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {existingVideos.length > 0 && (
              <div>
                <Label>Current Videos</Label>
                <div className="space-y-2 mt-2">
                  {existingVideos.map((vid, i) => (
                    <div key={i} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="text-sm truncate">{vid}</span>
                      <Button type="button" size="sm" variant="destructive" onClick={() => removeVideo(i)}><X className="h-3 w-3" /></Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div>
              <Label>Add New Videos</Label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center mt-2">
                <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                <Label htmlFor="new-videos" className="cursor-pointer text-blue-600 hover:text-blue-500 text-sm">Click to upload videos</Label>
                <Input id="new-videos" type="file" multiple accept="video/*" className="hidden" onChange={handleNewVideoUpload} />
                <p className="text-xs text-gray-500 mt-1">MP4, MOV, AVI up to 50MB each</p>
              </div>
              {newVideoFiles.length > 0 && (
                <div className="space-y-2 mt-2">
                  {newVideoFiles.map((file, i) => (
                    <div key={i} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="text-sm truncate">{file.name}</span>
                      <Button type="button" size="sm" variant="destructive" onClick={() => removeNewVideo(i)}><X className="h-3 w-3" /></Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Amenities</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {AMENITY_TYPE_ENUM_VALUES.map((amenity) => (
                <div key={amenity} className="flex items-center space-x-2">
                  <Checkbox id={`amenity-${amenity}`} checked={selectedAmenities.includes(amenity)} onCheckedChange={() => toggleAmenity(amenity)} />
                  <Label htmlFor={`amenity-${amenity}`} className="text-sm font-normal cursor-pointer">{amenity}</Label>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Nearby Facilities</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {NEARBY_FACILITY_ENUM_VALUES.map((facility) => (
                <div key={facility} className="flex items-center space-x-2">
                  <Checkbox id={`facility-${facility}`} checked={selectedFacilities.includes(facility)} onCheckedChange={() => toggleFacility(facility)} />
                  <Label htmlFor={`facility-${facility}`} className="text-sm font-normal cursor-pointer">{facility}</Label>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Occupancy & Rules</h3>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Current Males</Label><Input type="number" value={currentMales} onChange={(e) => setCurrentMales(e.target.value)} /></div>
              <div><Label>Current Females</Label><Input type="number" value={currentFemales} onChange={(e) => setCurrentFemales(e.target.value)} /></div>
            </div>
            <div><Label>House Rules</Label><Textarea value={houseRules} onChange={(e) => setHouseRules(e.target.value)} rows={3} /></div>
            <div className="space-y-3">
              <div className="flex items-center space-x-2"><Checkbox id="ensuite" checked={ensuite} onCheckedChange={(c) => setEnsuite(c as boolean)} /><Label htmlFor="ensuite" className="font-normal cursor-pointer">Ensuite bathroom</Label></div>
              <div className="flex items-center space-x-2"><Checkbox id="pets" checked={pets} onCheckedChange={(c) => setPets(c as boolean)} /><Label htmlFor="pets" className="font-normal cursor-pointer">Pets allowed</Label></div>
              <div className="flex items-center space-x-2"><Checkbox id="ownerOccupied" checked={ownerOccupied} onCheckedChange={(c) => setOwnerOccupied(c as boolean)} /><Label htmlFor="ownerOccupied" className="font-normal cursor-pointer">Owner occupied</Label></div>
              <div className="flex items-center space-x-2"><Checkbox id="available" checked={available} onCheckedChange={(c) => setAvailable(c as boolean)} /><Label htmlFor="available" className="font-normal cursor-pointer">Currently available</Label></div>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : 'Save Changes'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
