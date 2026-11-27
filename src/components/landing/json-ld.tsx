import { dentistFullName, services, site } from "@/config/site";

/** Dados estruturados schema.org do tipo Dentist */
export function DentistJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "Dentist",
    name: site.name,
    description: site.description,
    url: site.url,
    image: `${site.url}/opengraph-image`,
    telephone: site.contact.whatsappDisplay,
    email: site.contact.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      addressLocality: site.address.city,
      addressRegion: site.address.state,
      postalCode: site.address.postalCode,
      addressCountry: site.address.country,
    },
    geo: { "@type": "GeoCoordinates", latitude: site.address.geo.lat, longitude: site.address.geo.lng },
    openingHours: site.openingHours.map((h) => h.schema).filter(Boolean),
    sameAs: [site.social.instagramUrl],
    employee: {
      "@type": "Person",
      name: dentistFullName(),
      jobTitle: "Cirurgião-dentista",
      identifier: site.dentist.cro,
    },
    availableService: services.map((s) => ({ "@type": "MedicalProcedure", name: s.name })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
