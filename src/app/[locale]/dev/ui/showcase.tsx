"use client";

import { ArrowUpRightIcon, LoaderCircleIcon, MenuIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { LeadForm, type LeadFormState } from "@/components/forms/lead-form";
import { Section } from "@/components/layout/section";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@/components/ui/navigation-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import { Textarea } from "@/components/ui/textarea";

const variants = ["default", "outline", "ghost", "link"] as const;

const services = [
  ["custom-software", "Software custom"],
  ["it-consulting", "Konsultasi IT"],
  ["developer-talent", "Pencarian developer"],
  ["cloud-infrastructure", "Infrastruktur cloud"],
] as const;

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-6 border-t py-12">
      <h2 className="text-title">{title}</h2>
      {children}
    </section>
  );
}

function ServiceSelect(props: React.ComponentProps<typeof SelectTrigger> & { value?: string }) {
  const { value, ...trigger } = props;
  return (
    <Select defaultValue={value} disabled={trigger.disabled}>
      <SelectTrigger {...trigger}>
        <SelectValue placeholder="Pilih layanan" />
      </SelectTrigger>
      <SelectContent>
        {services.map(([slug, name]) => (
          <SelectItem key={slug} value={slug} disabled={slug === "developer-talent"}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Every state of the form, with the messages of the current language. */
function LeadForms() {
  const locale = useLocale();
  const t = useTranslations("forms");
  const codes = useTranslations("errors.codes");
  const [tried, setTried] = useState(false);
  const states: [string, LeadFormState][] = [
    // Submitting shows the success panel taking the focus. Nothing is sent.
    ["Kosong", { status: tried ? "sent" : "idle" }],
    [
      "Error per field",
      {
        status: "invalid",
        errors: {
          name: t("name.required"),
          email: t("email.invalid"),
          company: t("company.tooLong"),
          phone: t("phone.invalid"),
          service: t("service.required"),
          message: t("message.tooShort"),
          consent: t("consent.required"),
        },
      },
    ],
    ["Mengirim", { status: "sending" }],
    ["Gagal", { status: "failed", message: codes("unavailable") }],
    ["Sukses", { status: "sent" }],
  ];

  return (
    <div className="grid gap-12 lg:grid-cols-2">
      {states.map(([name, state]) => (
        <div key={name} data-lead={state.status}>
          <h3 className="mb-6 font-medium">{name}</h3>
          {/* The page is Indonesian, the form follows the locale of the URL. */}
          <div lang={locale}>
            <LeadForm state={state} onSubmit={() => setTried(true)} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Showcase() {
  const [locale, setLocale] = useState("id");
  const [crashed, setCrashed] = useState(false);
  if (crashed) throw new Error("Triggered from /dev/ui to show error.tsx");

  return (
    <Section>
      <div className="flex flex-wrap items-center gap-6 pb-12">
        {/* On <html>, because overlays are portaled to <body>. */}
        <Button variant="outline" onClick={() => document.documentElement.classList.toggle("dark")}>
          Ganti tema
        </Button>
        <Button variant="outline" onClick={() => setCrashed(true)}>
          Picu error
        </Button>
      </div>

      <Group title="Button">
        {variants.map((variant) => (
          <div key={variant} className="flex flex-wrap items-center gap-4">
            <Button variant={variant}>Mulai Proyek Anda</Button>
            <Button variant={variant} size="lg">
              Lihat Portofolio
            </Button>
            <Button variant={variant} disabled>
              Tidak aktif
            </Button>
            <Button variant={variant} aria-disabled aria-busy>
              <LoaderCircleIcon aria-hidden className="animate-spin" />
              Mengirim
            </Button>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-4">
          <Button variant="outline" size="icon" aria-label="Buka menu">
            <MenuIcon aria-hidden />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Buka menu" disabled>
            <MenuIcon aria-hidden />
          </Button>
          <Button variant="outline" asChild>
            <a href="https://wa.me">
              Chat WhatsApp
              <ArrowUpRightIcon aria-hidden />
            </a>
          </Button>
        </div>
      </Group>

      <Group title="Card">
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>
                <h3>Surface</h3>
              </CardTitle>
              <CardDescription>
                Kami membangun software custom, menyiapkan infrastruktur, dan mencarikan developer
                untuk tim Anda.
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <Button variant="link">Lihat Layanan</Button>
            </CardFooter>
          </Card>
          <Card variant="outline">
            <CardHeader>
              <CardTitle>
                <h3>Outline</h3>
              </CardTitle>
              <CardDescription>Proposal dikirim 48 jam setelah discovery call.</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </Group>

      <Group title="Accordion">
        <Accordion type="single" collapsible defaultValue="cost">
          <AccordionItem value="cost">
            <AccordionTrigger>Apakah discovery call berbayar?</AccordionTrigger>
            <AccordionContent>
              Tidak. Discovery call gratis selama 30 menit, dan proposal dikirim 48 jam setelahnya.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="contact">
            <AccordionTrigger>
              Dengan siapa saya berkomunikasi selama proyek berjalan?
            </AccordionTrigger>
            <AccordionContent>
              Langsung dengan lead engineer, lewat WhatsApp, Slack, atau email. Update dikirim
              setiap minggu.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="erp" disabled>
            <AccordionTrigger>Kapan Xyn ERP tersedia? (tidak aktif)</AccordionTrigger>
            <AccordionContent>Xyn ERP masih direncanakan.</AccordionContent>
          </AccordionItem>
        </Accordion>
      </Group>

      <Group title="Sheet dan DropdownMenu">
        <div className="flex flex-wrap items-center gap-4">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline">Buka sheet</Button>
            </SheetTrigger>
            <SheetContent closeLabel="Tutup menu">
              <SheetTitle>Menu</SheetTitle>
              <div className="flex flex-col items-start gap-2">
                {["Layanan", "Portofolio", "Tentang", "Insight"].map((label) => (
                  <SheetClose key={label} asChild>
                    <Button variant="ghost">{label}</Button>
                  </SheetClose>
                ))}
              </div>
            </SheetContent>
          </Sheet>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">Pilih bahasa</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuRadioGroup value={locale} onValueChange={setLocale}>
                <DropdownMenuRadioItem value="id">Bahasa Indonesia</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuItem disabled>Bahasa lain (tidak aktif)</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </Group>

      <Group title="NavigationMenu">
        <NavigationMenu id="navigation" aria-label="Contoh navigasi">
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuLink asChild active>
                <a href="#navigation">Layanan</a>
              </NavigationMenuLink>
            </NavigationMenuItem>
            {["Portofolio", "Tentang", "Insight"].map((label) => (
              <NavigationMenuItem key={label}>
                <NavigationMenuLink asChild>
                  <a href="#navigation">{label}</a>
                </NavigationMenuLink>
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>
      </Group>

      <Group title="Field, Input, Textarea, Select, Checkbox">
        <div className="grid gap-12 md:grid-cols-3">
          <FieldGroup>
            <h3 className="font-medium">Default</h3>
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                type="email"
                placeholder="nama@perusahaan.com"
                aria-describedby="email-hint"
              />
              <FieldDescription id="email-hint">
                Kami membalas dalam 24 jam pada hari kerja.
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="service">Layanan</FieldLabel>
              <ServiceSelect id="service" />
            </Field>
            <Field>
              <FieldLabel htmlFor="message">Kebutuhan proyek</FieldLabel>
              <Textarea
                id="message"
                defaultValue="Kami perlu sistem perawatan mesin untuk pabrik."
              />
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="consent" />
              <FieldLabel htmlFor="consent">
                Saya setuju data ini dipakai untuk membalas kiriman saya.
              </FieldLabel>
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="nda" defaultChecked />
              <FieldLabel htmlFor="nda">Saya perlu NDA sebelum berdiskusi.</FieldLabel>
            </Field>
          </FieldGroup>

          <FieldGroup>
            <h3 className="font-medium">Error</h3>
            <Field>
              <FieldLabel htmlFor="email-error">Email</FieldLabel>
              <Input
                id="email-error"
                type="email"
                defaultValue="nama@"
                aria-invalid
                aria-describedby="email-error-text"
              />
              <FieldError id="email-error-text">
                Tulis alamat email lengkap, misalnya nama@perusahaan.com.
              </FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="service-error">Layanan</FieldLabel>
              <ServiceSelect
                id="service-error"
                aria-invalid
                aria-describedby="service-error-text"
              />
              <FieldError id="service-error-text">Pilih satu layanan.</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="message-error">Kebutuhan proyek</FieldLabel>
              <Textarea id="message-error" aria-invalid aria-describedby="message-error-text" />
              <FieldError id="message-error-text">Jelaskan kebutuhan proyek Anda.</FieldError>
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="consent-error" aria-invalid aria-describedby="consent-error-text" />
              <FieldContent>
                <FieldLabel htmlFor="consent-error">
                  Saya setuju data ini dipakai untuk membalas kiriman saya.
                </FieldLabel>
                <FieldError id="consent-error-text">Persetujuan ini wajib.</FieldError>
              </FieldContent>
            </Field>
          </FieldGroup>

          <FieldGroup>
            <h3 className="font-medium">Tidak aktif</h3>
            <Field data-disabled>
              <FieldLabel htmlFor="email-disabled">Email</FieldLabel>
              <Input id="email-disabled" placeholder="nama@perusahaan.com" disabled />
            </Field>
            <Field data-disabled>
              <FieldLabel htmlFor="service-disabled">Layanan</FieldLabel>
              <ServiceSelect id="service-disabled" value="custom-software" disabled />
            </Field>
            <Field data-disabled>
              <FieldLabel htmlFor="message-disabled">Kebutuhan proyek</FieldLabel>
              <Textarea id="message-disabled" disabled />
            </Field>
            <Field orientation="horizontal" data-disabled>
              <Checkbox id="nda-disabled" defaultChecked disabled />
              <FieldLabel htmlFor="nda-disabled">Saya perlu NDA sebelum berdiskusi.</FieldLabel>
            </Field>
          </FieldGroup>
        </div>
      </Group>

      <Group title="LeadForm">
        <LeadForms />
      </Group>

      <Group title="Skeleton">
        <div role="status" className="flex max-w-sm flex-col gap-4">
          <span className="sr-only">Memuat artikel</span>
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </Group>

      <Group title="Sonner">
        <div className="flex flex-wrap items-center gap-4">
          <Button
            variant="outline"
            onClick={() =>
              toast.success("Kebutuhan proyek terkirim", {
                description: "Kami membalas dalam 24 jam pada hari kerja.",
              })
            }
          >
            Toast sukses
          </Button>
          <Button
            variant="outline"
            onClick={() => toast.error("Kiriman gagal. Coba lagi atau hubungi kami di WhatsApp.")}
          >
            Toast gagal
          </Button>
        </div>
      </Group>
      <Toaster containerAriaLabel="Notifikasi" />
    </Section>
  );
}
