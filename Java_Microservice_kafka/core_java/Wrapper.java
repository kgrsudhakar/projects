
class Wrapper {

    public static void main(String[] args) {
        System.out.println("Wrapper class");

        int a = 10;

        Integer obj1 = Integer.valueOf(a); // manual boxing
        Integer obj2 = a; // auto boxing

        int x = obj1.intValue(); // manual unboxing
        int y = obj2; // auto unboxing

        System.out.println("Integer object: " + obj1);
        System.out.println("Integer object: " + obj2);
        System.out.println("Unboxed value: " + x);
        System.out.println("Unboxed value: " + y);

    }
}
