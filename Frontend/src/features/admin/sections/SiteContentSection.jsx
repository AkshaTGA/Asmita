import React, { useCallback } from 'react';
import Tabs from '../components/Tabs';
import ResourceManager from '../components/ResourceManager';
import { Badge } from '../components/ui';
import { contentService } from '../../../services/content.service';
import { venuesService } from '../../venues/services/venues.service';
import { accommodationService } from '../../accommodation/services/accommodation.service';
import useList from '../lib/useList';

const PUBLISH = { name: 'is_published', label: 'Show on website', type: 'checkbox' };
const visibleCol = {
  key: 'is_published',
  label: 'Visible',
  render: (r) => <Badge tone={r.is_published === false ? 'warn' : 'good'}>{r.is_published === false ? 'Hidden' : 'Shown'}</Badge>
};
const ADMIN_VIEW = { includeUnpublished: 'true' };

const SPONSOR_CATEGORIES = [
  'Title Sponsor', 'Associate Sponsor', 'Sports Equipment Partner', 'Food & Beverage Partner', 'Media Partner', 'Logistics Partner'
].map((c) => ({ value: c, label: c }));

const num = (v) => (v === '' || v === null || v === undefined ? undefined : Number(v));

function AccommodationBlocks() {
  const [venues] = useList(useCallback(() => venuesService.getAll(), []));
  const load = useCallback(() => accommodationService.getAllBlocks(ADMIN_VIEW), []);
  return (
    <ResourceManager
      title="Accommodation blocks"
      noun="Block"
      load={load}
      create={accommodationService.createBlock}
      update={accommodationService.updateBlock}
      remove={accommodationService.deleteBlock}
      searchKeys={['name', 'gender']}
      initial={{ gender: 'All', is_published: true }}
      toRow={(r) => ({ amenities: Array.isArray(r.amenities) ? r.amenities.join(', ') : '' })}
      toPayload={(v) => ({
        ...v,
        venue_id: num(v.venue_id) ?? null,
        capacity: num(v.capacity),
        allocated: num(v.allocated),
        amenities: String(v.amenities || '').split(',').map((a) => a.trim()).filter(Boolean)
      })}
      columns={[
        { key: 'name', label: 'Block' },
        { key: 'gender', label: 'For' },
        { key: 'capacity', label: 'Capacity' },
        { key: 'allocated', label: 'Allocated' },
        visibleCol
      ]}
      fields={[
        { name: 'name', label: 'Name', required: true },
        { name: 'venue_id', label: 'Building', type: 'select', options: venues.map((v) => ({ value: v.id, label: v.name })) },
        { name: 'gender', label: 'For', type: 'select', required: true, options: ['All', 'Boys', 'Girls'].map((g) => ({ value: g, label: g })) },
        { name: 'capacity', label: 'Capacity', type: 'number' },
        { name: 'allocated', label: 'Allocated', type: 'number' },
        { name: 'check_in_time', label: 'Check-in time' },
        { name: 'check_out_time', label: 'Check-out time' },
        { name: 'amenities', label: 'Amenities', hint: 'Comma-separated, e.g. Wi-Fi, Mess, Laundry' },
        { name: 'instructions', label: 'Instructions', type: 'textarea' },
        { name: 'contact_person', label: 'Contact person' },
        { name: 'contact_phone', label: 'Contact phone' },
        PUBLISH
      ]}
    />
  );
}

function AccommodationSteps() {
  const [venues] = useList(useCallback(() => venuesService.getAll(), []));
  const load = useCallback(() => accommodationService.getAllSteps(ADMIN_VIEW), []);
  const venueOptions = venues.map((v) => ({ value: v.id, label: v.name }));
  return (
    <ResourceManager
      title="Arrival steps"
      noun="Step"
      load={load}
      create={accommodationService.createStep}
      update={accommodationService.updateStep}
      remove={accommodationService.deleteStep}
      searchKeys={['title']}
      initial={{ is_published: true }}
      toPayload={(v) => ({
        ...v,
        step_number: num(v.step_number),
        start_facility_id: num(v.start_facility_id) ?? null,
        destination_facility_id: num(v.destination_facility_id) ?? null,
        distance_meters: num(v.distance_meters),
        estimated_minutes: num(v.estimated_minutes)
      })}
      columns={[{ key: 'step_number', label: 'Step' }, { key: 'title', label: 'Title' }, { key: 'estimated_minutes', label: 'Minutes' }, visibleCol]}
      fields={[
        { name: 'step_number', label: 'Step number', type: 'number', required: true },
        { name: 'title', label: 'Title', required: true },
        { name: 'description', label: 'Description', type: 'textarea' },
        { name: 'start_facility_id', label: 'Starts at', type: 'select', options: venueOptions },
        { name: 'destination_facility_id', label: 'Ends at', type: 'select', options: venueOptions },
        { name: 'distance_meters', label: 'Distance (m)', type: 'number' },
        { name: 'estimated_minutes', label: 'Time (minutes)', type: 'number' },
        { name: 'landmarks', label: 'Landmarks', type: 'textarea' },
        { name: 'image_url', label: 'Image URL', type: 'url' },
        PUBLISH
      ]}
    />
  );
}

export default function SiteContentSection() {
  const tabs = [
    {
      id: 'sponsors',
      label: 'Sponsors',
      render: () => (
        <ResourceManager
          title="Sponsors"
          noun="Sponsor"
          load={contentService.getSponsors}
          create={contentService.createSponsor}
          update={contentService.updateSponsor}
          remove={contentService.deleteSponsor}
          searchKeys={['name', 'category']}
          initial={{ category: 'Associate Sponsor', is_published: true, display_order: 0 }}
          toPayload={(v) => ({ ...v, display_order: num(v.display_order) })}
          columns={[{ key: 'name', label: 'Name' }, { key: 'category', label: 'Category' }, visibleCol]}
          fields={[
            { name: 'name', label: 'Name', required: true },
            { name: 'category', label: 'Category', type: 'select', options: SPONSOR_CATEGORIES, required: true },
            { name: 'logo_url', label: 'Cover photo / logo URL', type: 'url', required: true, placeholder: 'https://example.com/sponsor.png', hint: 'Direct image link (.png, .jpg, .webp, .svg). Google Drive and Dropbox share links are converted automatically; Drive files must be shared as "Anyone with the link".' },
            { name: 'website_url', label: 'Website', type: 'url' },
            { name: 'display_order', label: 'Order', type: 'number' },
            PUBLISH
          ]}
        />
      )
    },
    {
      id: 'speakers',
      label: 'Speakers',
      render: () => (
        <ResourceManager
          title="Speakers & guests"
          noun="Speaker"
          load={contentService.getSpeakers}
          create={contentService.createSpeaker}
          update={contentService.updateSpeaker}
          remove={contentService.deleteSpeaker}
          searchKeys={['name', 'role']}
          initial={{ is_published: true, display_order: 0 }}
          toPayload={(v) => ({ ...v, display_order: num(v.display_order) })}
          columns={[{ key: 'name', label: 'Name' }, { key: 'role', label: 'Role' }, visibleCol]}
          fields={[
            { name: 'name', label: 'Name', required: true },
            { name: 'role', label: 'Role', required: true },
            { name: 'topic', label: 'Topic' },
            { name: 'bio', label: 'Bio', type: 'textarea' },
            { name: 'image_url', label: 'Photo URL', type: 'url' },
            { name: 'display_order', label: 'Order', type: 'number' },
            PUBLISH
          ]}
        />
      )
    },
    {
      id: 'coordinators',
      label: 'Coordinators',
      render: () => (
        <ResourceManager
          title="Coordinators"
          noun="Coordinator"
          load={contentService.getTeamMembers}
          create={contentService.createTeamMember}
          update={contentService.updateTeamMember}
          remove={contentService.deleteTeamMember}
          searchKeys={['name', 'role']}
          initial={{ is_published: true, display_order: 0 }}
          toPayload={(v) => ({ ...v, display_order: num(v.display_order) })}
          columns={[{ key: 'name', label: 'Name' }, { key: 'role', label: 'Role' }, visibleCol]}
          fields={[
            { name: 'name', label: 'Name', required: true },
            { name: 'role', label: 'Role', required: true },
            { name: 'email', label: 'Email', type: 'email' },
            { name: 'phone', label: 'Phone' },
            { name: 'image_url', label: 'Photo URL', type: 'url' },
            { name: 'social_link', label: 'Social link', type: 'url' },
            { name: 'display_order', label: 'Order', type: 'number' },
            PUBLISH
          ]}
        />
      )
    },
    {
      id: 'venues',
      label: 'Venues & map',
      render: () => (
        <ResourceManager
          title="Campus venues"
          noun="Venue"
          load={venuesService.getAll}
          create={venuesService.create}
          update={venuesService.update}
          remove={venuesService.delete}
          searchKeys={['name', 'type']}
          initial={{ type: 'sports_venue', element: 'fire', is_published: true }}
          deleteWarning="Matches keep their data but lose this venue."
          toPayload={(v) => ({ ...v, latitude: num(v.latitude), longitude: num(v.longitude) })}
          columns={[{ key: 'name', label: 'Name' }, { key: 'type', label: 'Type' }, visibleCol]}
          fields={[
            { name: 'name', label: 'Name', required: true },
            { name: 'type', label: 'Type', type: 'select', required: true, options: [{ value: 'sports_venue', label: 'Sports venue' }, { value: 'facility', label: 'Facility' }] },
            { name: 'element', label: 'Element', type: 'select', required: true, options: ['fire', 'earth', 'water', 'air', 'ether'].map((e) => ({ value: e, label: e })) },
            { name: 'description', label: 'Description', type: 'textarea' },
            { name: 'directions_from_entrance', label: 'Directions', type: 'textarea' },
            { name: 'latitude', label: 'Latitude', type: 'number' },
            { name: 'longitude', label: 'Longitude', type: 'number' },
            { name: 'image_url', label: 'Image URL', type: 'url' },
            PUBLISH
          ]}
        />
      )
    },
    { id: 'blocks', label: 'Accommodation', render: () => <AccommodationBlocks /> },
    { id: 'steps', label: 'Arrival steps', render: () => <AccommodationSteps /> }
  ];
  return <Tabs tabs={tabs} />;
}
