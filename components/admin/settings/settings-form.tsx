'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Store,
  Globe,
  CreditCard,
  Truck,
  Bell,
  Mail,
  Save,
  Key,
} from 'lucide-react'
import { SITE_NAME } from '@/lib/site'

export function SettingsForm() {
  // Store settings
  const [storeName, setStoreName] = useState(SITE_NAME)
  const [storeEmail, setStoreEmail] = useState('contact@dimocenter.al')
  const [storePhone, setStorePhone] = useState('+1 (555) 000-0000')
  const [storeAddress, setStoreAddress] = useState('123 Fragrance Avenue, Paris, France')
  
  // Localization
  const [currency, setCurrency] = useState('ALL')
  const [language, setLanguage] = useState('en')
  const [timezone, setTimezone] = useState('Europe/Paris')
  
  // Shipping
  const [freeShippingThreshold, setFreeShippingThreshold] = useState('150')
  const [defaultShippingRate, setDefaultShippingRate] = useState('12')
  const [enableInternational, setEnableInternational] = useState(true)
  
  // Notifications
  const [emailNewOrder, setEmailNewOrder] = useState(true)
  const [emailNewCustomer, setEmailNewCustomer] = useState(false)
  
  // WooCommerce API
  const [wooUrl, setWooUrl] = useState('https://yourstore.com')
  const [wooKey, setWooKey] = useState('')
  const [wooSecret, setWooSecret] = useState('')

  const handleSave = () => {
    console.log('Saving settings...')
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="w-full justify-start">
          <TabsTrigger value="general" className="gap-2">
            <Store className="h-4 w-4" />
            General
          </TabsTrigger>
          <TabsTrigger value="localization" className="gap-2">
            <Globe className="h-4 w-4" />
            Localization
          </TabsTrigger>
          <TabsTrigger value="shipping" className="gap-2">
            <Truck className="h-4 w-4" />
            Shipping
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="h-4 w-4" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="api" className="gap-2">
            <Key className="h-4 w-4" />
            API
          </TabsTrigger>
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Store className="h-4 w-4" />
                Store Information
              </CardTitle>
              <CardDescription>
                Basic information about your store
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="store-name">Store Name</Label>
                  <Input
                    id="store-name"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="store-email">Email Address</Label>
                  <Input
                    id="store-email"
                    type="email"
                    value={storeEmail}
                    onChange={(e) => setStoreEmail(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="store-phone">Phone Number</Label>
                  <Input
                    id="store-phone"
                    value={storePhone}
                    onChange={(e) => setStorePhone(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="store-address">Address</Label>
                  <Input
                    id="store-address"
                    value={storeAddress}
                    onChange={(e) => setStoreAddress(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Localization Settings */}
        <TabsContent value="localization">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Globe className="h-4 w-4" />
                Localization
              </CardTitle>
              <CardDescription>
                Configure regional settings for your store
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Currency</Label>
                  <Select value={currency} onValueChange={setCurrency}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Albanian Lek (ALL)</SelectItem>
                      <SelectItem value="EUR">Euro (EUR)</SelectItem>
                      <SelectItem value="USD">US Dollar (USD)</SelectItem>
                      <SelectItem value="GBP">British Pound (GBP)</SelectItem>
                      <SelectItem value="CHF">Swiss Franc (CHF)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Language</Label>
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="fr">French</SelectItem>
                      <SelectItem value="de">German</SelectItem>
                      <SelectItem value="es">Spanish</SelectItem>
                      <SelectItem value="it">Italian</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Timezone</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Europe/Paris">Europe/Paris</SelectItem>
                      <SelectItem value="Europe/London">Europe/London</SelectItem>
                      <SelectItem value="America/New_York">America/New York</SelectItem>
                      <SelectItem value="America/Los_Angeles">America/Los Angeles</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Shipping Settings */}
        <TabsContent value="shipping">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Truck className="h-4 w-4" />
                Shipping Settings
              </CardTitle>
              <CardDescription>
                Configure shipping rates and options
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="free-shipping">Free Shipping Threshold ({currency})</Label>
                  <Input
                    id="free-shipping"
                    type="number"
                    value={freeShippingThreshold}
                    onChange={(e) => setFreeShippingThreshold(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Orders above this amount qualify for free shipping
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shipping-rate">Default Shipping Rate ({currency})</Label>
                  <Input
                    id="shipping-rate"
                    type="number"
                    value={defaultShippingRate}
                    onChange={(e) => setDefaultShippingRate(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Standard shipping rate for domestic orders
                  </p>
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <Label>International Shipping</Label>
                  <p className="text-sm text-muted-foreground">
                    Enable shipping to international destinations
                  </p>
                </div>
                <Switch
                  checked={enableInternational}
                  onCheckedChange={setEnableInternational}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notification Settings */}
        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Bell className="h-4 w-4" />
                Email Notifications
              </CardTitle>
              <CardDescription>
                Configure when you receive email notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <Label>New Order Notification</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive an email when a new order is placed
                    </p>
                  </div>
                </div>
                <Switch
                  checked={emailNewOrder}
                  onCheckedChange={setEmailNewOrder}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="flex items-center gap-3">
                  <Bell className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <Label>New Customer Registration</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive an email when a new customer registers
                    </p>
                  </div>
                </div>
                <Switch
                  checked={emailNewCustomer}
                  onCheckedChange={setEmailNewCustomer}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* API Settings */}
        <TabsContent value="api">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Key className="h-4 w-4" />
                WooCommerce API
              </CardTitle>
              <CardDescription>
                Connect your WooCommerce store to sync products, orders, and customers
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="woo-url">Store URL</Label>
                <Input
                  id="woo-url"
                  placeholder="https://yourstore.com"
                  value={wooUrl}
                  onChange={(e) => setWooUrl(e.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="woo-key">Consumer Key</Label>
                  <Input
                    id="woo-key"
                    type="password"
                    placeholder="ck_xxxxxxxxxxxxxxxxxxxxx"
                    value={wooKey}
                    onChange={(e) => setWooKey(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="woo-secret">Consumer Secret</Label>
                  <Input
                    id="woo-secret"
                    type="password"
                    placeholder="cs_xxxxxxxxxxxxxxxxxxxxx"
                    value={wooSecret}
                    onChange={(e) => setWooSecret(e.target.value)}
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                You can generate API keys in your WooCommerce dashboard under WooCommerce {'->'} Settings {'->'} Advanced {'->'} REST API
              </p>
              <Button variant="outline" className="mt-2">
                Test Connection
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave}>
          <Save className="mr-2 h-4 w-4" />
          Save Settings
        </Button>
      </div>
    </div>
  )
}
