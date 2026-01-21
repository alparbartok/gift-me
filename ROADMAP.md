# Gift Me! - Product Roadmap

> A comprehensive feature roadmap for the Gift Me! app. Each feature includes detailed specifications to guide implementation.

---

## Table of Contents

1. [Gift Coordination](#1-gift-coordination)
2. [Events & Occasions](#2-events--occasions)
3. [Discovery & Suggestions](#3-discovery--suggestions)
4. [Sharing & Access](#4-sharing--access)
5. [Monetization Strategy](#5-monetization-strategy)

---

## 1. Gift Coordination

Features that help friends and family coordinate gift-giving without spoiling surprises.

### 1.1 Item Reservation (Claiming)

**Problem:** Multiple people might buy the same gift, or nobody buys it because everyone assumes someone else will.

**Solution:** Allow friends to "claim" an item they intend to purchase, visible to other friends but hidden from the wishlist owner.

**User Stories:**
- As a friend, I want to mark an item as "I'll get this" so others know not to buy it
- As a friend, I want to see which items are still available to purchase
- As a wishlist owner, I don't want to know who is buying what (preserve surprise)

**Technical Specifications:**

```typescript
// New field on WishlistItem
interface WishlistItem {
  // ... existing fields
  reservation?: {
    claimedBy: string;        // User ID of claimer
    claimedAt: Date;
    status: 'claimed' | 'purchased' | 'cancelled';
    purchasedAt?: Date;
  };
}
```

**Firestore Rules:**
- Owner cannot read `reservation` field on their own items
- Friends can read/write `reservation` on items they have access to
- Only the claimer can modify their own reservation

**UI/UX:**
- Show "Claim" button on unclaimed items (for friends viewing)
- Show "Claimed by [Name]" badge (for friends, hidden from owner)
- Show "Release" option if claimer changes their mind
- Show "Mark as Purchased" to confirm the purchase
- Owner sees item as normal (no indication of claim status)

**Edge Cases:**
- What if claimer never purchases? Consider auto-expire after event date
- What if item is edited/deleted after claiming? Notify claimer
- Multiple people want to claim same item → First come, first served

---

### 1.2 Group Gifting (Money Pooling)

**Problem:** Expensive items are hard for one person to buy alone.

**Solution:** Allow multiple friends to contribute money toward a single gift.

**User Stories:**
- As a friend, I want to contribute a portion toward an expensive gift
- As an organizer, I want to create a pool and invite others to contribute
- As a contributor, I want to see how much has been raised vs. the goal

**Technical Specifications:**

```typescript
interface GiftPool {
  id: string;
  wishlistItemId: string;
  organizerId: string;           // User who started the pool
  targetAmount: number;          // Item price or custom goal
  currentAmount: number;         // Total contributed
  currency: string;              // 'USD', 'EUR', etc.
  status: 'active' | 'funded' | 'purchased' | 'cancelled';
  contributions: Contribution[];
  createdAt: Date;
  deadline?: Date;               // Optional deadline for contributions
}

interface Contribution {
  userId: string;
  amount: number;
  pledgedAt: Date;
  status: 'pledged' | 'paid';    // Pledged = intent, Paid = actually sent
  paymentMethod?: string;
}
```

**Payment Options (MVP - No real payments):**
- Track pledges only (honor system)
- Organizer collects money externally (Venmo, PayPal, cash)
- Show contribution progress bar

**Payment Options (Future - Real payments):**
- Stripe Connect for pooling
- Apple Pay / Google Pay integration
- Platform takes small fee (2-3%)

**UI/UX:**
- "Start a Pool" button on items above certain price threshold
- Progress bar showing funded amount
- List of contributors (optionally anonymous)
- Organizer dashboard to manage pool
- Notifications when pool reaches goal

---

### 1.3 Surprise Mode

**Problem:** Wishlist owners might accidentally see claim information or pool progress.

**Solution:** A toggle that ensures all gift coordination is completely hidden from the owner.

**User Stories:**
- As a wishlist owner, I want the option to be completely surprised
- As a friend, I want confidence that my gift plans are truly hidden

**Technical Specifications:**

```typescript
interface Wishlist {
  // ... existing fields
  surpriseMode: boolean;  // Default: true
}
```

**Behavior when Surprise Mode is ON:**
- Owner cannot see: reservations, pools, who viewed their wishlist
- All coordination data filtered server-side (security rules)
- Owner sees simple item status: "Available" for all items

**Behavior when Surprise Mode is OFF:**
- Owner can see who claimed items (after event or always)
- Useful for personal shopping lists or registries

---

### 1.4 Thank You Notes / Reactions

**Problem:** No way to acknowledge and thank gift givers within the app.

**Solution:** After receiving a gift, owner can send a thank you reaction to the giver.

**User Stories:**
- As a gift receiver, I want to thank the person who bought my gift
- As a gift giver, I want to know my gift was received and appreciated

**Technical Specifications:**

```typescript
interface ThankYouNote {
  id: string;
  itemId: string;
  fromUserId: string;            // Wishlist owner
  toUserId: string;              // Gift giver
  message?: string;              // Optional personal message
  reaction: 'heart' | 'star' | 'party' | 'hug';
  imageUrl?: string;             // Optional photo with the gift
  createdAt: Date;
}
```

**Flow:**
1. After event date, owner marks item as "Received"
2. App reveals who bought it (if reservation exists)
3. Owner can send a thank you with reaction/message/photo
4. Giver receives notification with the thank you

**UI/UX:**
- "I received this!" button appears after event date
- Thank you composer with reaction picker
- Optional camera for gift photo
- Thank you inbox for gift givers

---

## 2. Events & Occasions

Features that organize wishlists around specific dates and celebrations.

### 2.1 Event-Based Wishlists

**Problem:** Users have different gift needs for different occasions.

**Solution:** Allow wishlists to be linked to specific events with dates.

**User Stories:**
- As a user, I want separate wishlists for my birthday vs. Christmas
- As a friend, I want to see which wishlist is relevant right now
- As a user, I want to reuse my birthday wishlist each year

**Technical Specifications:**

```typescript
interface Wishlist {
  // ... existing fields
  event?: {
    name: string;                // "Birthday 2025", "Christmas", "Wedding"
    type: EventType;
    date?: Date;                 // Specific date (birthday)
    recurring?: boolean;         // Repeats annually
    endDate?: Date;              // For ranges (wedding registry)
  };
}

type EventType =
  | 'birthday'
  | 'christmas'
  | 'hanukkah'
  | 'wedding'
  | 'baby_shower'
  | 'graduation'
  | 'housewarming'
  | 'anniversary'
  | 'other';
```

**Features:**
- Event type icons/themes
- Auto-archive after event date
- Recurring events reset yearly
- Priority sorting (upcoming events first)

**UI/UX:**
- Event picker when creating wishlist
- Date selector for the event
- Visual distinction between event types (icons, colors)
- "Days until" countdown on wishlist header

---

### 2.2 Event Countdown

**Problem:** Friends might not know when an event is happening.

**Solution:** Display prominent countdown timers on event-linked wishlists.

**User Stories:**
- As a friend, I want to know how much time I have to buy a gift
- As a wishlist owner, I want to build excitement for my event

**Technical Specifications:**

Uses the `event.date` field from Event-Based Wishlists.

**Display Logic:**
- More than 30 days: Show "X days until [Event]"
- 7-30 days: Show "X days" with increased urgency styling
- Less than 7 days: Show "X days left!" with urgent styling
- Day of: Show "Today!" with celebration styling
- Past: Show "Event passed" or archive

**UI/UX:**
- Countdown badge on wishlist cards
- Animated countdown on wishlist detail page
- Optional: Countdown widget for home screen (iOS/Android)

---

### 2.3 Birthday & Anniversary Reminders

**Problem:** Users forget friends' birthdays and miss gift-giving opportunities.

**Solution:** Proactive notifications before friends' events.

**User Stories:**
- As a user, I want to be reminded of friends' upcoming birthdays
- As a user, I want enough advance notice to buy and ship a gift
- As a user, I want to control which friends I get reminders for

**Technical Specifications:**

```typescript
interface UserSettings {
  // ... existing fields
  eventReminders: {
    enabled: boolean;
    advanceNoticeDays: number[];  // e.g., [14, 7, 1] = 2 weeks, 1 week, day before
    friendsToRemind: 'all' | 'favorites' | string[];  // User IDs
  };
}
```

**Data Sources:**
- Friend's birthday from their profile
- Event dates from their wishlists
- Group events

**Notification Content:**
- "[Friend]'s birthday is in 2 weeks! View their wishlist"
- Include direct link to their wishlist
- Quick action: "View Wishlist" / "Remind me later"

**Privacy:**
- Only remind for friends who have shared their birthday
- Only show wishlists that are shared with the user

---

### 2.4 Secret Santa / Gift Exchange

**Problem:** Coordinating Secret Santa or gift exchanges is done outside the app.

**Solution:** Built-in gift exchange coordination within groups.

**User Stories:**
- As a group admin, I want to organize a Secret Santa for my group
- As a participant, I want to know who I'm buying for (and only who I'm buying for)
- As a participant, I want to see my giftee's wishlist

**Technical Specifications:**

```typescript
interface GiftExchange {
  id: string;
  groupId: string;
  name: string;                  // "Family Christmas 2025"
  type: 'secret_santa' | 'white_elephant' | 'custom';
  organizerId: string;
  budget?: {
    min: number;
    max: number;
    currency: string;
  };
  eventDate: Date;
  signupDeadline: Date;
  status: 'signup' | 'assigned' | 'active' | 'completed';
  participants: ExchangeParticipant[];
  exclusions?: Exclusion[];      // People who shouldn't be matched
  createdAt: Date;
}

interface ExchangeParticipant {
  userId: string;
  joinedAt: Date;
  assignedTo?: string;           // User ID of their giftee
  hasViewed: boolean;            // Seen their assignment
  wishlistId?: string;           // Their wishlist for this exchange
}

interface Exclusion {
  userId1: string;
  userId2: string;
  reason?: string;               // "Spouses", "Assigned last year"
}
```

**Algorithm:**
- Random assignment with exclusion support
- Ensure no loops (A→B, B→A)
- Consider "no repeat from last year" rule

**Features:**
- Signup period with deadline
- Budget guidelines
- Automatic assignment with algorithm
- Reveal animation for assignments
- Direct link to giftee's wishlist
- Optional: Track previous years' assignments

**UI/UX:**
- "Create Gift Exchange" in group settings
- Signup flow with wishlist selection
- Dramatic reveal animation when assignments are made
- "Who am I buying for?" quick access
- Giftee's wishlist with Secret Santa context

---

## 3. Discovery & Suggestions

Features that help users discover gift ideas and get inspired.

### 3.1 Gift Ideas / Curated Suggestions

**Problem:** Users don't always know what to add to their wishlist.

**Solution:** Provide curated gift suggestions organized by category.

**User Stories:**
- As a user, I want inspiration for what to add to my wishlist
- As a friend, I want ideas for gifts when the wishlist is empty or unhelpful
- As a user, I want suggestions relevant to my interests

**Technical Specifications:**

```typescript
interface GiftIdea {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  priceRange: {
    min: number;
    max: number;
    currency: string;
  };
  categories: string[];          // ['tech', 'home', 'fashion']
  tags: string[];                // ['cozy', 'practical', 'luxury']
  ageRange?: [number, number];   // [18, 35]
  gender?: 'any' | 'male' | 'female';
  occasion?: EventType[];
  affiliateLinks?: {
    retailer: string;
    url: string;
  }[];
  popularity: number;            // Engagement score
  createdAt: Date;
  featured: boolean;
}

interface GiftIdeaCategory {
  id: string;
  name: string;                  // "Tech Gadgets", "Cozy Home"
  icon: string;
  color: string;
  description: string;
  sortOrder: number;
}
```

**Content Strategy:**
- Manually curated lists (editorial)
- Seasonal collections (Holiday Gift Guide)
- Price-based collections (Under $25, Splurge-Worthy)
- Recipient-based (For Dad, For Best Friend)

**Monetization:**
- Affiliate links to retailers (earn commission)
- Sponsored placements (clearly marked)

**UI/UX:**
- "Discover" or "Ideas" tab in navigation
- Browse by category
- "Add to Wishlist" quick action
- Seasonal/featured collections on home

---

### 3.2 Popular Items / Trending

**Problem:** Users want to know what others are wishing for.

**Solution:** Show anonymized trending items across the platform.

**User Stories:**
- As a user, I want to see what's popular right now
- As a user, I want validation that my wishlist items are desirable

**Technical Specifications:**

```typescript
// Aggregated data (privacy-preserving)
interface TrendingItem {
  id: string;
  normalizedTitle: string;       // Cleaned/grouped title
  category: string;
  imageUrl: string;
  averagePrice: number;
  wishlistCount: number;         // How many wishlists include this
  trend: 'rising' | 'stable' | 'falling';
  trendScore: number;
  lastUpdated: Date;
}
```

**Privacy Considerations:**
- Only aggregate anonymous data
- Minimum threshold before showing (e.g., 10+ wishlists)
- No personally identifiable information

**Implementation:**
- Background job to aggregate and cluster similar items
- Use product title normalization / fuzzy matching
- Update trending scores periodically

**UI/UX:**
- "Trending" section in Discover
- Category filters
- "Add Similar" action

---

### 3.3 "What to Get For..." Recommendations

**Problem:** Friends don't know what to buy when a wishlist doesn't help.

**Solution:** AI-powered gift recommendations based on recipient profile.

**User Stories:**
- As a friend, I want gift ideas tailored to the person I'm buying for
- As a user, I want to describe someone and get relevant suggestions

**Technical Specifications:**

```typescript
interface GiftRecommendationRequest {
  // Option A: Based on user profile
  recipientUserId?: string;

  // Option B: Custom description
  recipientDescription?: {
    age?: number;
    gender?: string;
    interests?: string[];
    relationship?: string;        // 'friend', 'parent', 'partner'
    occasion?: EventType;
    budget?: { min: number; max: number };
  };
}

interface GiftRecommendation {
  ideas: GiftIdea[];
  reasoning: string;             // "Based on their interest in cooking..."
  confidence: number;
}
```

**Data Sources for Personalization:**
- User's interests/bio from profile
- Categories of items in their wishlists
- Age, if provided
- Previous gift patterns

**Implementation Options:**
- Rule-based matching (MVP)
- ML-based recommendations (future)
- LLM-powered suggestions (future)

**Privacy:**
- Only use data the recipient has made visible
- Clear opt-out for being included in recommendations

---

## 4. Sharing & Access

Features that make wishlists more accessible and shareable.

### 4.1 Public Wishlist Links

**Problem:** Sharing wishlists requires the recipient to have the app.

**Solution:** Generate public web links that work without the app.

**User Stories:**
- As a user, I want to share my wishlist with anyone via link
- As a recipient, I want to view a wishlist without downloading an app
- As a user, I want control over which wishlists are public

**Technical Specifications:**

```typescript
interface Wishlist {
  // ... existing fields
  sharing: {
    visibility: 'private' | 'friends' | 'public';
    publicSlug?: string;         // e.g., "sarah-birthday-2025"
    publicUrl?: string;          // Full URL
    allowAnonymousClaims: boolean;
    password?: string;           // Optional password protection
  };
}
```

**Web View Requirements:**
- Server-rendered or static page (SEO, fast load)
- Mobile-responsive design
- Shows items with images, prices, links
- "Claim" functionality for guests (with email/name)
- CTA to download the app
- Owner branding/photo

**Technical Implementation:**
- Next.js web app or Expo Web
- Dynamic routes: `giftme.app/w/[slug]`
- Open Graph meta tags for link previews
- Rate limiting to prevent abuse

**Security:**
- Public slugs are non-guessable (UUID or random words)
- Optional password protection
- Owner can revoke/regenerate link anytime
- Anonymous claims require email verification

---

### 4.2 Multiple Wishlists

**Problem:** Users need different wishlists for different purposes.

**Solution:** Allow users to create and manage multiple wishlists.

**User Stories:**
- As a user, I want separate wishlists for birthday, Christmas, and home
- As a user, I want to share different wishlists with different people
- As a user, I want a default wishlist for quick adds

**Technical Specifications:**

Already partially implemented with the new wishlist structure:

```typescript
interface Wishlist {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  isDefault: boolean;            // Primary wishlist
  // ... other fields
}
```

**Features:**
- Create new wishlists from home screen
- Set default wishlist for quick adds
- Move/copy items between wishlists
- Delete wishlist (with confirmation)
- Wishlist-specific sharing settings

**Free vs. Premium:**
- Free: 1-3 wishlists
- Premium: Unlimited wishlists

**UI/UX:**
- Wishlist selector/tabs on home screen
- "Create New Wishlist" action
- Swipe to switch between wishlists
- Long-press item to move to another wishlist

---

### 4.3 Wishlist Templates

**Problem:** Creating wishlists for common occasions is repetitive.

**Solution:** Pre-made templates with suggested categories and items.

**User Stories:**
- As a new user, I want a quick-start template for my wishlist
- As a user planning a wedding, I want registry category suggestions
- As a user, I want to customize templates to my needs

**Technical Specifications:**

```typescript
interface WishlistTemplate {
  id: string;
  name: string;                  // "Baby Shower Essentials"
  description: string;
  eventType: EventType;
  icon: string;
  color: string;
  categories: TemplateCategory[];
  suggestedItems?: GiftIdea[];
  popularity: number;
}

interface TemplateCategory {
  name: string;                  // "Nursery", "Feeding", "Clothing"
  description: string;
  suggestedItemCount: number;
  exampleItems: string[];        // Item name suggestions
}
```

**Template Types:**
- **Birthday** - General gift categories
- **Wedding Registry** - Home, kitchen, experiences
- **Baby Shower** - Nursery, clothing, gear by age
- **Housewarming** - Room-by-room suggestions
- **Christmas** - Gift categories
- **Graduation** - Dorm, career, experiences

**Flow:**
1. User selects "Create from Template"
2. Choose template type
3. Template creates wishlist with categories/suggestions
4. User customizes and adds their specific items

---

## 5. Monetization Strategy

### 5.1 Free Tier

**Included:**
- 1-2 wishlists
- Up to 30 items per wishlist
- Basic groups (up to 3)
- Share via QR code
- Basic event linking

### 5.2 Premium Tier ("Gift Me! Plus")

**Price:** $3.99/month or $29.99/year

**Included:**
- Unlimited wishlists
- Unlimited items
- Unlimited groups
- Public wishlist links
- All wishlist templates
- Priority event reminders
- Gift exchange organization
- Group gifting/pooling features
- Price tracking (future)
- Custom themes (future)
- No ads

### 5.3 Revenue Opportunities

**Affiliate Revenue:**
- Gift idea links to retailers
- Earn commission on purchases

**Premium Features:**
- Subscription revenue

**Future:**
- Group pooling transaction fees (2-3%)
- Sponsored gift ideas (clearly marked)

---

## Implementation Priority

### Phase 1: Foundation (Next)
1. Multiple Wishlists (partially done)
2. Event-Based Wishlists
3. Event Countdown

### Phase 2: Coordination
4. Item Reservation (Claiming)
5. Surprise Mode
6. Birthday Reminders

### Phase 3: Sharing
7. Public Wishlist Links
8. Wishlist Templates

### Phase 4: Social
9. Thank You Notes
10. Group Gifting
11. Secret Santa

### Phase 5: Discovery
12. Gift Ideas (Curated)
13. Popular/Trending
14. AI Recommendations

---

## Technical Debt & Prerequisites

Before implementing new features, consider:

- [ ] **Wishlist refactoring** - Ensure new structure is stable
- [ ] **Notification system** - Robust for reminders/coordination
- [ ] **Web presence** - For public links (Expo Web or separate)
- [ ] **Analytics** - Track feature usage for prioritization
- [ ] **Payment infrastructure** - For premium tier (RevenueCat/Stripe)

---

*Last updated: January 2025*
