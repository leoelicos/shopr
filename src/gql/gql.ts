/* eslint-disable */
import * as types from './graphql';



/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "\n  query Categories {\n    categories {\n      id\n      name\n      slug\n    }\n  }\n": typeof types.CategoriesDocument,
    "\n  query Products($filter: ProductFilter) {\n    products(filter: $filter) {\n      id\n      name\n      slug\n      tagline\n      image\n      imageAlt\n      priceCents\n      quantity\n      inStock\n      category {\n        name\n        slug\n      }\n    }\n  }\n": typeof types.ProductsDocument,
    "\n  query Product($slug: String!) {\n    product(slug: $slug) {\n      id\n      name\n      slug\n      tagline\n      description\n      image\n      imageAlt\n      priceCents\n      quantity\n      inStock\n      category {\n        name\n        slug\n      }\n    }\n  }\n": typeof types.ProductDocument,
    "\n  query Me {\n    me {\n      id\n      firstName\n      lastName\n      email\n    }\n  }\n": typeof types.MeDocument,
    "\n  query Orders {\n    me {\n      id\n      orders {\n        id\n        purchasedAt\n        totalCents\n        itemCount\n        items {\n          productId\n          slug\n          name\n          image\n          imageAlt\n          priceCents\n          quantity\n        }\n      }\n    }\n  }\n": typeof types.OrdersDocument,
    "\n  query CheckoutResult($sessionId: String!) {\n    checkoutResult(sessionId: $sessionId) {\n      id\n      purchasedAt\n      totalCents\n      itemCount\n      items {\n        productId\n        slug\n        name\n        image\n        imageAlt\n        priceCents\n        quantity\n      }\n    }\n  }\n": typeof types.CheckoutResultDocument,
    "\n  mutation Signup($input: SignupInput!) {\n    signup(input: $input) {\n      id\n      firstName\n    }\n  }\n": typeof types.SignupDocument,
    "\n  mutation Login($email: String!, $password: String!) {\n    login(email: $email, password: $password) {\n      id\n      firstName\n    }\n  }\n": typeof types.LoginDocument,
    "\n  mutation Logout {\n    logout\n  }\n": typeof types.LogoutDocument,
    "\n  mutation CreateCheckoutSession($items: [CartItemInput!]!) {\n    createCheckoutSession(items: $items) {\n      url\n      demo\n    }\n  }\n": typeof types.CreateCheckoutSessionDocument,
};
const documents: Documents = {
    "\n  query Categories {\n    categories {\n      id\n      name\n      slug\n    }\n  }\n": types.CategoriesDocument,
    "\n  query Products($filter: ProductFilter) {\n    products(filter: $filter) {\n      id\n      name\n      slug\n      tagline\n      image\n      imageAlt\n      priceCents\n      quantity\n      inStock\n      category {\n        name\n        slug\n      }\n    }\n  }\n": types.ProductsDocument,
    "\n  query Product($slug: String!) {\n    product(slug: $slug) {\n      id\n      name\n      slug\n      tagline\n      description\n      image\n      imageAlt\n      priceCents\n      quantity\n      inStock\n      category {\n        name\n        slug\n      }\n    }\n  }\n": types.ProductDocument,
    "\n  query Me {\n    me {\n      id\n      firstName\n      lastName\n      email\n    }\n  }\n": types.MeDocument,
    "\n  query Orders {\n    me {\n      id\n      orders {\n        id\n        purchasedAt\n        totalCents\n        itemCount\n        items {\n          productId\n          slug\n          name\n          image\n          imageAlt\n          priceCents\n          quantity\n        }\n      }\n    }\n  }\n": types.OrdersDocument,
    "\n  query CheckoutResult($sessionId: String!) {\n    checkoutResult(sessionId: $sessionId) {\n      id\n      purchasedAt\n      totalCents\n      itemCount\n      items {\n        productId\n        slug\n        name\n        image\n        imageAlt\n        priceCents\n        quantity\n      }\n    }\n  }\n": types.CheckoutResultDocument,
    "\n  mutation Signup($input: SignupInput!) {\n    signup(input: $input) {\n      id\n      firstName\n    }\n  }\n": types.SignupDocument,
    "\n  mutation Login($email: String!, $password: String!) {\n    login(email: $email, password: $password) {\n      id\n      firstName\n    }\n  }\n": types.LoginDocument,
    "\n  mutation Logout {\n    logout\n  }\n": types.LogoutDocument,
    "\n  mutation CreateCheckoutSession($items: [CartItemInput!]!) {\n    createCheckoutSession(items: $items) {\n      url\n      demo\n    }\n  }\n": types.CreateCheckoutSessionDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Categories {\n    categories {\n      id\n      name\n      slug\n    }\n  }\n"): typeof import('./graphql').CategoriesDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Products($filter: ProductFilter) {\n    products(filter: $filter) {\n      id\n      name\n      slug\n      tagline\n      image\n      imageAlt\n      priceCents\n      quantity\n      inStock\n      category {\n        name\n        slug\n      }\n    }\n  }\n"): typeof import('./graphql').ProductsDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Product($slug: String!) {\n    product(slug: $slug) {\n      id\n      name\n      slug\n      tagline\n      description\n      image\n      imageAlt\n      priceCents\n      quantity\n      inStock\n      category {\n        name\n        slug\n      }\n    }\n  }\n"): typeof import('./graphql').ProductDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Me {\n    me {\n      id\n      firstName\n      lastName\n      email\n    }\n  }\n"): typeof import('./graphql').MeDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Orders {\n    me {\n      id\n      orders {\n        id\n        purchasedAt\n        totalCents\n        itemCount\n        items {\n          productId\n          slug\n          name\n          image\n          imageAlt\n          priceCents\n          quantity\n        }\n      }\n    }\n  }\n"): typeof import('./graphql').OrdersDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query CheckoutResult($sessionId: String!) {\n    checkoutResult(sessionId: $sessionId) {\n      id\n      purchasedAt\n      totalCents\n      itemCount\n      items {\n        productId\n        slug\n        name\n        image\n        imageAlt\n        priceCents\n        quantity\n      }\n    }\n  }\n"): typeof import('./graphql').CheckoutResultDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation Signup($input: SignupInput!) {\n    signup(input: $input) {\n      id\n      firstName\n    }\n  }\n"): typeof import('./graphql').SignupDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation Login($email: String!, $password: String!) {\n    login(email: $email, password: $password) {\n      id\n      firstName\n    }\n  }\n"): typeof import('./graphql').LoginDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation Logout {\n    logout\n  }\n"): typeof import('./graphql').LogoutDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateCheckoutSession($items: [CartItemInput!]!) {\n    createCheckoutSession(items: $items) {\n      url\n      demo\n    }\n  }\n"): typeof import('./graphql').CreateCheckoutSessionDocument;


export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}
